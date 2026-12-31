import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { perpendicularFrame } from "../rigid-transforms/perpendicularFrame";
import { SAME_DIRECTION } from "../shape-separation/SAME_DIRECTION";
import { SEPARATION_SHARE } from "../shape-separation/SEPARATION_SHARE";
import { addScaled } from "../vectors/vector3/addScaled";
import { dot } from "../vectors/vector3/dot";
import { scale } from "../vectors/vector3/scale";
import type { ISurfaceDriftMap } from "./ISurfaceDriftMap";
import type { ISurfaceDriftView } from "./ISurfaceDriftView";
import type { ISurfaceFeature } from "./ISurfaceFeature";
import type { ISurfaceForm } from "./ISurfaceForm";
import type { ISurfaceGap } from "./ISurfaceGap";
import type { ISurfaceGapBend } from "./ISurfaceGapBend";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapDrift } from "./ISurfaceGapDrift";
import type { ISurfaceGapDriftRow } from "./ISurfaceGapDriftRow";
import type { ISurfaceGapDriftUndecided } from "./ISurfaceGapDriftUndecided";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { SURFACE_DRIFT_MISS } from "./SURFACE_DRIFT_MISS";
import { SURFACE_DRIFT_MOTION } from "./SURFACE_DRIFT_MOTION";
import type { SurfaceDriftRow } from "./SurfaceDriftRow";
import { driftSharedArea } from "./driftSharedArea";
import { driftSharedLine } from "./driftSharedLine";
import { driftSharedSpots } from "./driftSharedSpots";
import { driftSinglePlace } from "./driftSinglePlace";
import { findNearestSurfaces } from "./findNearestSurfaces";
import { formSurface } from "./formSurface";
import { gatherNearestSurfaces } from "./gatherNearestSurfaces";
import { isSinglePart } from "./isSinglePart";
import { listSurfaceFeatures } from "./listSurfaceFeatures";
import { mixDriftRows } from "./mixDriftRows";
import { readSurfaceGap } from "./readSurfaceGap";
import { relatePlaced } from "./relatePlaced";
import { viewSurfaceDrift } from "./viewSurfaceDrift";

/**
 * Read the gap between two placed surfaces, and how the place of touch travels over each of them while they move.
 *
 * The speed of that place depends on the curvature of both surfaces there, and is a linear function of the motion
 * wherever both are smooth or a shared part stays whole. The answer gives that function in closed form with a bound
 * of its error, and no difference of two readings. Where the function changes from one side of the place to the other,
 * such as between the side and the cap of a capsule, it is `undecided`.
 *
 * Triangles count as they are drawn, flat with sharp edges.
 *
 * @param placeA Place of A's frame in a common frame, with a unit quaternion.
 * @param work Made by `createSurfaceGapWorkspace` for these two among others.
 * @param out Receives the reading of {@link readSurfaceGap}. Where the surfaces share a length or an area, its places are the middle of that.
 */
export function readSurfaceGapDrift(
  first: ISurfaceGapBody,
  placeA: IAutoMovieRigidTransform,
  second: ISurfaceGapBody,
  placeB: IAutoMovieRigidTransform,
  work: ISurfaceGapWorkspace,
  out: ISurfaceGap,
): ISurfaceGapDrift {
  if (!readSurfaceGap(first, placeA, second, placeB, Infinity, work, out)) return undecided("normal");
  const a: ISurfaceGapBody = first.local ?? first, b: ISurfaceGapBody = second.local ?? second;
  const { distance: gap, normal, pointA, pointB } = out;
  let only: boolean = out.only;
  if (isSinglePart(a) && isSinglePart(b)) {
    if (work.separation.several) return undecided("several");
  } else {
    if (work.several) return undecided("several");
    if (gap <= 0) {
      const found: boolean | ISurfaceGapDriftUndecided = lookAgain();
      if (typeof found !== "boolean") return found;
      only = found;
    }
  }

  const { u, v } = perpendicularFrame(normal);
  const viewA: ISurfaceDriftView = viewSurfaceDrift(a, 0, work, pointA, u, v, normal);
  const viewB: ISurfaceDriftView = viewSurfaceDrift(b, 1, work, pointB, u, v, normal);
  // The separation of two solids counts corners by the greater tolerance of both.
  const level: number = Math.max(toleranceOf(a), toleranceOf(b));
  const reach: number = only
    ? SURFACE_DRIFT_MISS * (a.reach + b.reach + Math.abs(gap))
    : Math.min(viewA.extent, viewB.extent);
  const list = (body: ISurfaceGapBody, side: 0 | 1, view: ISurfaceDriftView, other: ISurfaceGapBody) =>
    listSurfaceFeatures(
      body, side, view, reach, level,
      only ? Math.abs(gap) + (isSinglePart(other) ? other.reach : 0) : null,
      work,
    );
  const featuresA: readonly ISurfaceFeature[] | null = list(a, 0, viewA, b);
  const featuresB: readonly ISurfaceFeature[] | null = list(b, 1, viewB, a);
  if (!featuresA || !featuresB) return undecided("ridge");
  const sizeOf = (features: readonly ISurfaceFeature[]): number =>
    features.reduce((most, { size }) => Math.max(most, size), 0);
  const near: number = SURFACE_DRIFT_MISS * (sizeOf(featuresA) + sizeOf(featuresB) + Math.abs(gap));

  const map: ISurfaceDriftMap | "ridge" | "normal" = only
    ? single(featuresA, featuresB)
    : shared(featuresA, featuresB);
  if (typeof map === "string") return undecided(map);
  const [middleU, middleV] = map.middle;
  if (!only)
    for (const point of [pointA, pointB]) {
      point.x += middleU * u.x + middleV * v.x;
      point.y += middleU * u.y + middleV * v.y;
      point.z += middleU * u.z + middleV * v.z;
    }
  // B's place lies the gap further along the turning normal, and its own material passes below it.
  const overB = ([0, 1] as const).map((k): SurfaceDriftRow =>
    mixDriftRows([1, map.place[k]], [gap, map.turn[k]], [-1, SURFACE_DRIFT_MOTION.speed[k]]));
  return {
    type: "known",
    bends: [bendOf(map.forms[0], map.doubt), bendOf(map.forms[1], map.doubt)],
    overA: [rowOf(u, map.place[0]), rowOf(v, map.place[1])],
    overB: [rowOf(u, overB[0]!), rowOf(v, overB[1]!)],
    extents: map.extents.map(([x, y]) => addScaled(scale(u, x), v, y)),
    crossed: map.crossed,
    error: { linear: map.error, angular: map.error * map.size },
  };

  /**
   * Search the surfaces again just apart along the way out of a cut or a touch, where the normal of every pair is clear of rounding.
   *
   * @returns Whether one place alone is nearest, or why no rate belongs to it.
   */
  function lookAgain(): boolean | ISurfaceGapDriftUndecided {
    const size: number = a.reach + b.reach;
    const { placed } = work;
    if (gap < 0 && (isBall(a) || isBall(b))) {
      // A ball leaves a mesh over its deepest face, and another one may be as deep.
      const deepest: number = findNearestSurfaces(a, b, Infinity, work, -Infinity);
      if (Math.abs(deepest - gap) > LEVEL * size) return undecided("normal");
      gatherNearestSurfaces(a, b, deepest, work);
      if (work.several) return undecided("several");
    }
    const rest: number = REST * size;
    const asked: Float64Array = placed.slice(0, 3);
    placed[0] = asked[0]! - (rest - gap) * normal.x;
    placed[1] = asked[1]! - (rest - gap) * normal.y;
    placed[2] = asked[2]! - (rest - gap) * normal.z;
    const distance: number = findNearestSurfaces(a, b, Infinity, work);
    if (distance > 0 && distance < Infinity) gatherNearestSurfaces(a, b, distance, work);
    placed.set(asked);
    relatePlaced(placed, work.relative, work.translationErrors);
    if (Math.abs(distance - rest) > rest / 8 || dot(work.best.normal, normal) < SAME_DIRECTION)
      return undecided("normal");
    return work.several ? undecided("several") : work.best.only;
  }

  function single(one: readonly ISurfaceFeature[], two: readonly ISurfaceFeature[]): ISurfaceDriftMap | "ridge" | "normal" {
    return driftSinglePlace(formSurface(one, 0, 0, near), formSurface(two, 0, 0, near), gap);
  }

  function shared(one: readonly ISurfaceFeature[], two: readonly ISurfaceFeature[]): ISurfaceDriftMap | "ridge" | "normal" {
    const close: number = 2 * [...one, ...two].reduce((most, { slack }) => Math.max(most, slack), 0);
    return driftSharedArea(one, two, close) ??
      driftSharedLine(one, two, gap, close, near) ??
      driftSharedSpots(one, two, close, near) ??
      "normal";
  }

  function rowOf(axis: IAutoMovieVector3, [speedU, speedV, turnU, turnV, spin]: SurfaceDriftRow): ISurfaceGapDriftRow {
    return {
      axis,
      linear: addScaled(scale(u, speedU), v, speedV),
      angular: addScaled(addScaled(scale(u, turnU), v, turnV), normal, spin),
    };
  }

  function bendOf({ type, direction, bend: { uu, uv, vv }, sway }: ISurfaceForm, doubt: number): ISurfaceGapBend {
    const error: number = sway * doubt;
    if (type === "flat") return { axis: u, along: Infinity, across: Infinity, error };
    if (type === "edge") {
      const [du, dv] = direction;
      return {
        axis: addScaled(scale(u, du), v, dv),
        along: Infinity,
        across: dv * dv * uu - 2 * du * dv * uv + du * du * vv,
        error,
      };
    }
    const half: number = (uu - vv) / 2;
    const apart: number = hypotBinary64(half, uv);
    if (apart === 0) return { axis: u, along: uu, across: vv, error };
    // Double the angle of the wider direction has the parts `half` and `uv`. Its half follows without a loss of digits.
    const wide: number = Math.sqrt((apart + Math.abs(half)) / (2 * apart));
    const slim: number = uv / (2 * apart * wide);
    const [du, dv]: readonly [number, number] = half >= 0 ? [wide, slim] : [Math.abs(slim), uv < 0 ? -wide : wide];
    return {
      axis: addScaled(scale(u, du), v, dv),
      along: (uu + vv) / 2 + apart,
      across: Math.max(0, (uu + vv) / 2 - apart),
      error,
    };
  }
}

/** Share of the size at which two surfaces are held apart so that their normal is clear of rounding, as `partSurfaces` does. */
const REST: number = 1e-7;
/** Share of the size within which two ways out are as short, as `partSurfaces` counts them. */
const LEVEL: number = 1e-8;

function undecided(reason: ISurfaceGapDriftUndecided["reason"]): ISurfaceGapDriftUndecided {
  return { type: "undecided", reason };
}

function isBall({ cores }: ISurfaceGapBody): boolean {
  return cores?.length === 1 && cores[0]!.count === 1 && cores[0]!.disc === null;
}

/** Height within which the corners of a whole surface of one part count as one feature, metres. */
function toleranceOf(body: ISurfaceGapBody): number {
  if (!isSinglePart(body)) return 0;
  return body.cores ? body.cores[0]!.tolerance : SEPARATION_SHARE * body.reach;
}
