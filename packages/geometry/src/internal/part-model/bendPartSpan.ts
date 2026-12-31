import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieRigCoupling,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IModelForm } from "../model-form/IModelForm";
import { TURN_LIMIT } from "../model-runtime/TURN_LIMIT";
import { cellCourse } from "../model-runtime/cellCourse";
import { invertFrame } from "../model-runtime/invertFrame";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { facing } from "../rigid-transforms/transform/facing";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { roundingBound } from "../scalar-arithmetic/roundingBound";
import { add, cross, dot, length, scale, subtract } from "../vectors/vector3";

/** Rise shares of each quarter of one half for a cubic beam `f(t) = (3t - t^3) / 2`. */
const CUBIC_RISES: readonly number[] = [0.0859375, 0.2265625, 0.3203125, 0.3671875];
const LINEAR_RISES: readonly number[] = [1];
const RAD_TO_DEG: number = 180 / Math.PI;
const PERP_TOLERANCE: number = 1e-6;

/** Miss of a hinge between two rows for which a table is halved up to {@link FINE_DEPTH} times. */
const ANGLE_TOLERANCE_DEG: number = 1e-5;

/** Halvings after which only an interval is halved that misses the limit of a turn. */
const FINE_DEPTH: number = 6;

/**
 * Lower one `IAutoMoviePartAssembly.IBend` on a straight single-cell leaf into two symmetric
 * follower hinge chains (`Left` along `+course`, `Right` along `-course`) from the span's
 * geometric midpoint outward, keeping both endpoints on their rest line with equal draw-in.
 */
export function bendPartSpan(input: {
  readonly form: IAutoMoviePartAssembly.IBend["form"];
  readonly prefix: string;
  readonly cell: IModelForm;
  readonly shapeType: IAutoMoviePartLeaf.Shape["type"];
  readonly rootToMount: IAutoMovieTransform;
  readonly slideLinkId: string;
  readonly slideRange: readonly [number, number];
  readonly slideHome: number;
  readonly allocateId: (preferred: string) => string;
}): {
  readonly segments: readonly {
    readonly linkId: string;
    readonly partId: string;
    readonly parent: string;
    readonly restInParent: IAutoMovieTransform;
    readonly hingeRange: readonly [number, number];
    readonly form: IModelForm;
    readonly leafToHinge: IAutoMovieTransform;
    readonly frameInLink: IAutoMovieTransform;
    readonly coupling: IAutoMovieRigCoupling;
  }[];
  readonly reattach: (
    frameInLeaf: IAutoMovieTransform,
  ) => { readonly link: string; readonly frame: IAutoMovieTransform };
} {
  const {
    form: bendForm,
    prefix,
    cell,
    shapeType,
    rootToMount,
    slideLinkId,
    slideRange,
    slideHome,
    allocateId,
  } = input;
  if (bendForm !== "linear" && bendForm !== "cubic")
    throw new RangeError(`Unsupported bend form "${String(bendForm)}".`);

  const course = cellCourse(cell, shapeType);
  const toSlide = preparePoint({
    position: rootToMount.translation,
    rotation: rootToMount.rotation,
  });
  const pFrom: IAutoMovieVector3 = toSlide(course.from);
  const pTo: IAutoMovieVector3 = toSlide(course.to);
  const spanVec: IAutoMovieVector3 = subtract(pTo, pFrom);
  const spanLen: number = length(spanVec);
  if (spanLen === 0 || spanLen === Infinity)
    throw new RangeError("A bending span requires a positive finite course length.");
  const mid: IAutoMovieVector3 = scale(add(pFrom, pTo), 0.5);
  const u: IAutoMovieVector3 = scale(spanVec, 1 / spanLen);

  // Every slide joint moves along local +Y in its own link frame.
  if (Math.abs(u.y) > PERP_TOLERANCE)
    throw new RangeError(
      "A bending span's course must be perpendicular to the driving slide axis.",
    );

  const rises: readonly number[] =
    bendForm === "linear" ? LINEAR_RISES : CUBIC_RISES;
  const halfCount: number = rises.length;
  const segLen: number = spanLen / (2 * halfCount);
  const courseSeg: number = course.length / (2 * halfCount);

  const [lo, hi] = slideRange;
  if (lo === -Infinity || hi === Infinity || lo > hi)
    throw new RangeError("A bending span's driving slide requires a finite range.");
  const maxDisp: number = Math.max(Math.abs(lo - slideHome), Math.abs(hi - slideHome));
  const maxRise: number = rises[halfCount - 1]!;
  if (maxRise * maxDisp > segLen + weldDistance(segLen))
    throw new RangeError(
      `Slide travel ${maxDisp} m exceeds the bending span's geometric limit ${segLen / maxRise} m.`,
    );

  const thetaDeg = (idx: number, disp: number): number => {
    const cur: number = Math.max(-1, Math.min(1, (rises[idx]! * disp) / segLen));
    const prev: number =
      idx === 0 ? 0 : Math.max(-1, Math.min(1, (rises[idx - 1]! * disp) / segLen));
    return (asinBinary64(cur) - asinBinary64(prev)) * RAD_TO_DEG;
  };

  const segments: {
    readonly linkId: string;
    readonly partId: string;
    readonly parent: string;
    readonly restInParent: IAutoMovieTransform;
    readonly hingeRange: readonly [number, number];
    readonly form: IModelForm;
    readonly leafToHinge: IAutoMovieTransform;
    readonly frameInLink: IAutoMovieTransform;
    readonly coupling: IAutoMovieRigCoupling;
  }[] = [];

  // Left and Right halves are exact mirror images, so each segment index shares one
  // hinge range and one adaptive coupling table across both halves.
  const halfProfiles: readonly {
    readonly hingeRange: readonly [number, number];
    readonly rows: readonly { readonly leader: number; readonly follower: number }[];
  }[] = Array.from({ length: halfCount }, (_, idx: number) => {
    const rows = Object.freeze(
      buildBendRows(
        lo,
        hi,
        slideHome,
        (disp) => thetaDeg(idx, disp),
        rises[idx]! / segLen,
        // The hinges of one half add their misses at its end.
        (TURN_LIMIT / halfCount) * RAD_TO_DEG,
      ),
    );
    // The table includes both end stops. Reuse their samples for the hinge.
    const angleLo: number = rows[0]!.follower;
    const angleHi: number = rows.at(-1)!.follower;
    const hingeRange: readonly [number, number] =
      angleLo <= angleHi ? [angleLo, angleHi] : [angleHi, angleLo];
    return { hingeRange, rows };
  });

  type HalfEntry = {
    readonly linkId: string;
    readonly frameInSlide: IAutoMovieTransform;
  };
  const halves: [HalfEntry[], HalfEntry[]] = [[], []];
  const slideDir: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  for (const [sideIdx, sign, hand] of [
    [0, 1, "Left"],
    [1, -1, "Right"],
  ] as const) {
    const e: IAutoMovieVector3 = scale(u, sign);
    const axis: IAutoMovieVector3 = cross(slideDir, e);
    const hingeRot = facing(mid, axis, e).rotation;
    let parent: string = slideLinkId;

    for (let idx: number = 0; idx < halfCount; ++idx) {
      const k: number = idx + 1;
      const linkId: string = allocateId(`${prefix}${hand}${k}Bend`);
      const partId: string = allocateId(`${prefix}${hand}${k}`);
      const pivot: IAutoMovieVector3 = add(mid, scale(e, idx * segLen));
      const frameInSlide: IAutoMovieTransform = of(pivot, hingeRot);
      const restInParent: IAutoMovieTransform =
        idx === 0
          ? frameInSlide
          : {
              ...identity(),
              translation: { x: segLen, y: 0, z: 0 },
            };

      const near: number =
        sign === 1
          ? course.length / 2 + idx * courseSeg
          : course.length / 2 - (idx + 1) * courseSeg;
      const far: number =
        sign === 1
          ? course.length / 2 + (idx + 1) * courseSeg
          : course.length / 2 - idx * courseSeg;
      const segForm: IModelForm = course.cut(near, far);
      const leafToHinge: IAutoMovieTransform = compose(
        invertFrame(frameInSlide),
        rootToMount,
      );
      const frameInLink: IAutoMovieTransform = compose(leafToHinge, segForm.frame);

      const { hingeRange, rows } = halfProfiles[idx]!;
      const coupling: IAutoMovieRigCoupling = {
        type: "table",
        id: allocateId(`${linkId}#bend`),
        leader: { of: slideLinkId },
        follower: { of: linkId },
        rows,
      };

      segments.push({
        linkId,
        partId,
        parent,
        restInParent,
        hingeRange,
        form: segForm,
        leafToHinge,
        frameInLink,
        coupling,
      });
      halves[sideIdx].push({ linkId, frameInSlide });
      parent = linkId;
    }
  }

  const midTol: number = weldDistance(spanLen);
  const reattach = (
    frameInLeaf: IAutoMovieTransform,
  ): { readonly link: string; readonly frame: IAutoMovieTransform } => {
    const frameInSlide: IAutoMovieTransform = compose(rootToMount, frameInLeaf);
    const s: number = dot(subtract(frameInSlide.translation, mid), u);
    if (Math.abs(s) <= midTol) {
      return { link: slideLinkId, frame: frameInSlide };
    }
    const sideIdx: 0 | 1 = s > 0 ? 0 : 1;
    const dist: number = Math.abs(s);
    const segIdx: number = Math.min(
      halfCount - 1,
      Math.max(0, Math.ceil((dist - midTol) / segLen) - 1),
    );
    const target = halves[sideIdx][segIdx]!;
    return {
      link: target.linkId,
      frame: compose(invertFrame(target.frameInSlide), frameInSlide),
    };
  };

  return { segments, reattach };
}

/**
 * Lay the rows between which a hinge is read along a straight way.
 *
 * Every interval lies on one side of `home`, and its greatest miss is bounded by
 * {@link greatestArcsineMiss}, not by a reading between its rows.
 *
 * @param steep Sine of the segment's own slope for each metre of the slide.
 * @param limit Greatest miss of the hinge, degrees.
 */
function buildBendRows(
  lo: number,
  hi: number,
  home: number,
  evalAngle: (disp: number) => number,
  steep: number,
  limit: number,
): readonly { readonly leader: number; readonly follower: number }[] {
  if (lo === hi) {
    const val: number = evalAngle(lo - home);
    return [
      { leader: lo, follower: val },
      { leader: lo + 1, follower: val },
    ];
  }
  const rows: { readonly leader: number; readonly follower: number }[] = [];
  const sample = (a: number, fa: number, b: number, fb: number, depth: number): void => {
    const missed: number =
      greatestArcsineMiss(steep * (a - home), steep * (b - home)) * RAD_TO_DEG;
    const m: number = 0.5 * (a + b);
    if (missed > (depth < FINE_DEPTH ? ANGLE_TOLERANCE_DEG : limit) && a < m && m < b) {
      const fm: number = evalAngle(m - home);
      sample(a, fa, m, fm, depth + 1);
      sample(m, fm, b, fb, depth + 1);
    } else {
      rows.push({ leader: b, follower: fb });
    }
  };
  const fLo: number = evalAngle(lo - home);
  rows.push({ leader: lo, follower: fLo });
  if (lo < home && home < hi) {
    const fHome: number = evalAngle(0);
    sample(lo, fLo, home, fHome, 0);
    sample(home, fHome, hi, evalAngle(hi - home), 0);
  } else {
    sample(lo, fLo, hi, evalAngle(hi - home), 0);
  }
  return rows;
}

/**
 * The farthest that the arcsine leaves the straight way between two sines of one sign, radians.
 *
 * The arcsine is convex there, so it is farthest where its slope `1 / sqrt(1 - t²)` is that of the
 * straight way. A hinge is the arcsine of its own segment less that of the one before it, whose
 * sine is smaller at every place. Both miss to the same side and the second one by less, so this
 * bounds the miss of the hinge too.
 */
function greatestArcsineMiss(one: number, other: number): number {
  const [low, high]: readonly [number, number] = [
    Math.min(1, Math.abs(one), Math.abs(other)),
    Math.min(1, Math.max(Math.abs(one), Math.abs(other))),
  ];
  if (low === high) return 0;
  const from: number = asinBinary64(low);
  const slope: number = (asinBinary64(high) - from) / (high - low);
  const at: number = Math.min(
    high,
    Math.max(low, Math.sqrt(Math.max(0, (slope - 1) * (slope + 1))) / slope),
  );
  return from + slope * (at - low) - asinBinary64(at) + roundingBound(16, Math.PI / 2);
}
