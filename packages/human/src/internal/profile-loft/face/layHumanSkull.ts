import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
} from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanRigFrame } from "../IHumanRigFrame";
import type { IHumanLimbForm } from "../limb/IHumanLimbForm";
import type { IHumanNeck } from "../limb/IHumanNeck";
import { frameHumanLimb } from "../limb/frameHumanLimb";
import type { IHumanHeadBack } from "./IHumanHeadBack";

/**
 * Quarter ellipse of the back of the head from the opisthocranion down, as shares of the head's length.
 *
 * ESTIMATE: it leaves the skin of the small woman of `HUMAN_HEAD_FORM` by 5 mm at the nape point, where it
 * lies farther back, as the necks of the people here do.
 */
const OCCIPUT: { readonly high: number; readonly deep: number } = {
  high: 0.51,
  deep: 0.378,
};
/** The ellipse runs level at its lowest point, so the back leaves it before this share of its height. */
const LEVEL: number = 0.999;
/**
 * Places of the person's neck: the hollow of the nape over its middle, half the way over which its lean is
 * read there, one under the lowest section of the head, and the one from which the skin leaves the trunk's outline for a
 * measured hollow.
 *
 * ESTIMATE: the necks of the adults here lie farthest ahead between 1.2 and 1.3.
 */
const NAPE: { readonly hollow: number; readonly lean: number; readonly foot: number; readonly faded: number } = {
  hollow: 1.25,
  lean: 0.05,
  foot: -0.25,
  faded: 0.5,
};
/**
 * Least way from the bone back to the skin, as a share of the head's length: the spines of the vertebrae lie under it.
 *
 * ESTIMATE: only a neck that stands far ahead of its head comes so near.
 */
const COVER: number = 0.05;
/**
 * Tolerances derived from `HUMAN_SKIN_ACCURACY` (0.1 mm): a tenth of what is seen of the skin.
 * `LEAVE_TOL` is in millimetres on the occipital arc; `RAY_TOL` and `BACK_TOL` are dimensionless on ~100 mm spans.
 */
const LEAVE_TOL: number = 100 * HUMAN_SKIN_ACCURACY;
const RAY_TOL: number = 1e-4;
const BACK_TOL: number = 1e-4;
/**
 * Most of the way down from the opisthocranion to the hollow of the nape that belongs to the round of the occiput. The rest leads into the
 * hollow. A thin neck under a long head, as a child has, lies farther ahead than the usual ellipse reaches by then, and the ellipse is
 * deeper there. Followed to its lowest point it would leave a shelf close over the hollow.
 *
 * ESTIMATE: the usual ellipse leaves the adults here at two thirds of that way.
 */
const TUCKED: number = 0.65;
/** How far the skin between the axes of a vault's section stands out of its ellipse behind its middle. */
const SQUARE: number = 0.07;
/**
 * Limits of the same before the middle, where the vault passes through the temple at the least breadth of the forehead. That lies 1.9 and
 * 4.4 % out of the ellipse on the mean woman and man. As full as behind, the forehead stands over the temple and the brow as the rim of
 * a helmet.
 *
 * ESTIMATE: a forehead flatter or squarer than these is no skull.
 */
const TEMPLE: readonly [least: number, most: number] = [-0.05, 0.12];
/** Height of the widest place of the head over the tragion as a share of that of the vertex, by the head forms of helmets (IS 7692:1993, table 2): 45 and 48 mm. */
const WIDEST: number = 0.365;
/** Rounds in which a point is taken onto the closed vault, whose breadth follows the height at which it arrives. */
const ROUNDS: number = 4;
/**
 * How far the vault stands out of its ellipse halfway between a side and the vertex, how far a tape may bring it in and out, the steps in
 * which that tape is read, and the share to which it is met, a hundredth of a millimetre.
 *
 * Seen from the front these head forms follow an oval of the power 2.1 over their widest place, and 106 living men one of 2.03 (Claus,
 * McManus and Durand 1974, AD-787277). Halfway a power of 2.1 stands 1.7 % out of the ellipse.
 *
 * ESTIMATE: a corner flatter than the lower bound is no skull. In the
 * central coronal plane the normalized height is y + 4c(y³ − y⁵).
 * Its derivative at the pole is 1 − 8c. A larger c puts two peaks
 * above the vertex. The side and forehead terms stay below that bound.
 */
const CROWN: { readonly usual: number; readonly least: number; readonly most: number; readonly steps: number; readonly exact: number } =
  { usual: 0.017, least: -0.15, most: 1 / 8, steps: 24, exact: 1e-4 };
/**
 * Shares of the vault's height over the glabella from which the skin passes from the brow onto the closed vault, and at which it lies on
 * it, before the face and beside it. The sides have no brow and lie on it sooner; finishing the brow blend by 0.22 (~20 mm above glabella)
 * keeps the frontal squama strictly convex above the brow ridge.
 */
const RISE: { readonly from: number; readonly brow: number; readonly side: number } = {
  from: 0.05,
  brow: 0.22,
  side: 0.2,
};
/**
 * Degrees by which the forehead falls back from the glabella to the hairline, women then men (Oh et al. 2016, Arch Plast Surg
 * 43(3):293), and the height of the hairline over the glabella as a share of the vertex's.
 *
 * ESTIMATE: that survey prints no height of the hairline. It is taken at 50 mm, under a vertex at 88 and 96. The most that the
 * forehead stands out of the ellipse is the 4 mm by which the published surface of a small woman does (Robbins 1983), on half a length of
 * 93 mm with the 0.3 that `y z^2` has at the hairline.
 */
const FOREHEAD: { readonly slope: readonly [women: number, men: number]; readonly hairline: number; readonly most: number } = {
  slope: [12.5, 15.9],
  hairline: 0.54,
  most: 0.14,
};

/**
 * Lay the vault and the back of a head's form on one person.
 *
 * The vault has the head's own length and breadth. Seen from the side it is half an ellipse over the line from
 * the glabella to the opisthocranion. Seen from the front it is half an ellipse over its widest place, which lies a little higher, and a
 * quarter of one from there down to the ears. Its middle sections lean with the skull, so each takes the
 * chord that its plane cuts from the ellipse of the median. The back below that line is one
 * line for every section: a quarter ellipse, one hollow, and the back of the person's own neck. The
 * sections lie close together there, so their depth follows no tape of the face before them.
 *
 * @param form Form whose last station lies below the vault and whose closing end spans it.
 * @param joints Joints of the form on the person, in millimetres: left, up and forward.
 * @param glabella Foremost point of the vault's ellipse.
 * @param top Height of the vertex.
 * @param apex Deepest point of the nape, as far as it was measured.
 * @param ear Notch over the tragus of the left ear.
 * @param temple Left end of the least breadth of the forehead, over the brow.
 * @param arc Tape over the skin of the head from ear to ear, if one was measured.
 * @param notes Takes any tape the vault cannot meet.
 * @returns The form with the stations of the vault, whose skin the median sets. `vault` takes a point of the
 *   skin over the glabella out of the middle of the vault onto its closed surface, which three sections alone do not hold.
 *   `back` is the head behind the ears, where it is a surface over the height and not over the places of the bones.
 */
export function layHumanSkull(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], glabella: AutoMovieVector3Tuple, top: number,
  head: { readonly length: number; readonly cephalicIndex: number; readonly circumference: number }, neck: IHumanNeck,
  sex: IAutoMovieHumanBodyMeasures["sex"], apex: IApex, ear: AutoMovieVector3Tuple, temple: AutoMovieVector3Tuple, arc: number | undefined,
  notes: IAutoMovieConstructionDiagnostic[],
  precision: number = 1,
): {
  /** Height of the widest side of the vault in millimetres. */
  readonly widest: number;
  readonly laid: IHumanLimbForm; readonly vault: (
    point: AutoMovieVector3Tuple,
  ) => AutoMovieVector3Tuple; readonly back: IHumanHeadBack;
} {
  const frame: (place: number) => IHumanRigFrame = frameHumanLimb(
    joints,
    [0, 0, 1],
  );
  const { length, circumference } = head;
  const [, up, ahead] = glabella;
  const vault: IOval = {
    up,
    ahead: ahead - length / 2,
    high: top - up,
    deep: length / 2,
  };
  const { hollow, line, nape, behindAt }: ReturnType<typeof runBack> = runBack(
    {
      up,
      ahead: ahead + (OCCIPUT.deep - 1) * length,
      high: OCCIPUT.high * length,
      deep: OCCIPUT.deep * length,
    },
    neck,
    apex,
    precision,
  );
  const { from, to }: IHumanLimbForm.IRound = form.reach.round![0]!;
  const side: number = length * head.cephalicIndex / 200;
  // The widest place lies on the vault, also of a head whose ears sit low.
  const earHeight = ear[1];
  const earWidth = ear[0];
  const widest = Math.max(up, earHeight + WIDEST * (top - earHeight));
  const drop = widest - earHeight;
  const narrow = Math.min(1, earWidth / side);
  /** What is left of the breadth of the head at a height, by its square. */
  const left = (height: number): number => {
    const way: number = height > widest
      ? (height - widest) / (top - widest)
      : (widest - height) / drop;
    return height > widest
      ? Math.max(0, 1 - way * way)
      : 1 - (1 - narrow * narrow) * way * way;
  };
  /**
   * The breadth against that of an ellipse over the glabella, by its square. Up to the vertex both close, so the way that is left to it
   * is taken out of both.
   */
  const spread = (height: number): number => height > widest
    ? (vault.high * vault.high * (height + top - 2 * widest)) / ((top - widest) * (top - widest) * (height + top - 2 * up))
    : left(height) / (1 - ((height - up) / vault.high) * ((height - up) / vault.high));
  // The last section of the face lies at the glabella. The proportions of the form leave its front some 4 mm behind the person's, and the
  // map that brings it there would draw the forehead over it along. So its front lies on the vault's ellipse like those above it.
  const last: number = form.stations.at(-1)!.place;
  const lastFrame = frame(last);
  const brow = cut(lastFrame, vault);
  let deep: number = side;
  const over = (share: number): IHumanLimbForm.IStation => {
    const place: number = from + share * (to - from);
    const section = place === last ? lastFrame : frame(place);
    const { middle, half } = cut(section, vault);
    // The skin closes to a point at the last place, which keeps the depth of the section before it.
    if (share < 1) deep = half / Math.sqrt(1 - share * share);
    const radius: number = (side + deep) / 2;
    const behind: number = share > 0 ? middle - deep : behindAt(section);
    return {
      place,
      girth: { headCircumference: 2 * Math.PI * radius / circumference },
      ratio: deep / side,
      square: SQUARE,
      squareAhead: corner,
      side: 0,
      front: middle / radius,
      behind: -behind / radius,
      median: { front: middle + deep, behind },
    };
  };
  // The forehead stands out of the ellipse by a share of the way from the middle, times the height and the square of the way
  // ahead on the unit sphere, so that nothing changes on the glabella, at the vertex and at the sides. The square of the height would
  // leave the skin over the brow on the ellipse and bring it forward above that, with a hollow between the brow and the forehead.
  const slope: number = FOREHEAD.slope[sex === "female" ? 0 : 1] * Math.PI /
    180;
  const hairline: number = 1 -
    FOREHEAD.hairline * vault.high * AutoMovieGeometryMath.sin(slope) / (AutoMovieGeometryMath.cos(slope) *
    vault.deep);
  const beyond: number = AutoMovieGeometryMath.hypot(
    FOREHEAD.hairline,
    hairline,
  );
  const [rise, run]: [number, number] = [
    FOREHEAD.hairline / beyond,
    hairline / beyond,
  ];
  const forehead: number = AutoMovieGeometryMath.clamp(
    (beyond - 1) / (rise * run * run),
    0,
    FOREHEAD.most,
  );
  /** The fullness before the middle with which the vault passes through the temple. */
  const corner: number = (() => {
    const own: AutoMovieVector3Tuple = [
      temple[0] / side / Math.sqrt(spread(temple[1])),
      (temple[1] - up) / vault.high,
      (temple[2] - vault.ahead) / vault.deep,
    ];
    const far: number = AutoMovieGeometrySolidVector.norm(own);
    const [x, y, z]: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(own, 1 / far);
    // A temple at the side or behind the middle says nothing about the corner before it.
    return x * z <= 0
      ? SQUARE
      : AutoMovieGeometryMath.clamp((far - 1 - forehead * Math.max(0, y) * z * z) / (4 * x * x * z * z), ...TEMPLE);
  })();
  /** How far the skin stands out of the ellipse in a direction from its middle, on the unit sphere. */
  const stand = (x: number, y: number, z: number, crown: number): number => {
    const before: number = Math.max(0, z);
    return 1 +
      4 * (z > 0 ? corner : SQUARE) * x * x * z * z +
      4 * crown * x * x * y * y +
      forehead * Math.max(0, y) * before * before;
  };
  const coronal = (arc: number): number => {
    const depth = ear[2];
    const plane = (depth - vault.ahead) / vault.deep;
    return fillCrown(
      { arc, ear: [earWidth, earHeight, depth], plane },
      (cos, sin, share): AutoMovieVector3Tuple => {
        // The radial correction scales depth too. Find the point
        // on this ray of the finished vault in the plane of the ears.
        // At either pole x and y vanish, so the correction is one.
        let z: number | undefined;
        let x = cos;
        let y = sin;
        let far = 1;
        const read = (trial: number): number => {
          z = trial;
          const radius = Math.sqrt(1 - trial * trial);
          x = radius * cos;
          y = radius * sin;
          far = stand(x, y, trial, share);
          return trial * far - plane;
        };
        if (plane === 0) far = stand(x, y, 0, share);
        else {
          const root = AutoMovieGeometryMath.bracketedRoot(
            (trial) => trial === -1 || trial === 1 ? trial - plane : read(trial),
            -1,
            1,
            RAY_TOL * precision,
          );
          if (root !== z) read(root);
        }
        const height = up + vault.high * y * far;
        return [side * x * far * Math.sqrt(spread(height)), height, depth];
      },
      notes,
      precision,
    );
  };
  const crown = arc === undefined ? CROWN.usual : coronal(arc);
  /** Project a ray onto the vault, blending the face into it only above the brow. */
  const close = (point: AutoMovieVector3Tuple, blend: boolean): AutoMovieVector3Tuple => {
    const height: number = point[1];
    const oy: number = height - up;
    const high: number = oy / vault.high;
    if (blend && high <= RISE.from) return point;
    // Work in the original section units. Multiplication by rounded
    // reciprocals changes oblique rays and the surface they meet.
    const ox: number = point[0];
    const depth: number = point[2];
    const oz: number = depth - vault.ahead;
    const aside: number = ox / side;
    const along: number = oz / vault.deep;
    let share: number = 1;
    let before: number = 0;
    for (let round: number = 0; round < ROUNDS; ++round) {
      const sx: number = aside / Math.sqrt(spread(Math.min(top, up + share * oy)));
      const far: number = AutoMovieGeometryMath.hypot(sx, high, along);
      const invFar: number = 1 / far;
      const x: number = sx * invFar;
      const y: number = high * invFar;
      const z: number = along * invFar;
      const next: number = stand(x, y, z, crown) / far;
      const moved: number = Math.abs((next - share) * oy);
      share = next;
      before = Math.max(0, z);
      if (aside === 0 || oy <= 0 || moved <= LEAVE_TOL * precision) break;
    }
    // The rear needs the closed point directly. On the face only the
    // blended coordinates escape, so the projection and the blend can
    // finish in the same pass without an intermediate vector.
    const x = 0 + ox * share;
    const y = up + oy * share;
    const z = vault.ahead + oz * share;
    if (!blend) return [x, y, z];
    const take = AutoMovieGeometryUnitStepOperations.smoothstepBetween(
      RISE.from,
      RISE.side + (RISE.brow - RISE.side) * before * before,
      high,
    );
    const keep = 1 - take;
    // Preserve the zero origin and summation order of the two vector
    // terms, including signed zero on the mirror plane.
    return [
      0 + keep * ox + take * x,
      0 + keep * height + take * y,
      0 + keep * depth + take * z,
    ];
  };
  return {
    widest,
    vault: (point) => close(point, true),
    back: {
      up,
      middle: vault.ahead,
      square: SQUARE,
      hollow,
      line,
      nape,
      close: (point) => close(point, false),
      breadth: (height) => side * Math.sqrt(left(height)),
      lean: (1 - narrow * narrow) / (narrow * narrow * drop),
    },
    laid: {
      ...form,
      stations: [
        ...form.stations.map((station) => ({
          ...station,
          median: {
            ...(station.place === last && { front: brow.middle + brow.half }),
            behind: Math.min(-COVER * length, behindAt(station.place === last ? lastFrame : frame(station.place))),
          },
        })),
        ...[0, 0.5, 1].map(over),
      ],
    },
  };
}

/**
 * Find how full the vault is between its sides and the vertex, so that a tape over it from ear to ear has its measured length.
 *
 * @param skin Skin in the plane of the ears by direction from the side towards the vertex and fullness.
 */
function fillCrown(
  { arc, ear, plane }: ITape,
  skin: (cos: number, sin: number, share: number) => AutoMovieVector3Tuple,
  notes: IAutoMovieConstructionDiagnostic[],
  precision: number,
): number {
  if (Math.abs(plane) >= 1) {
    notes.push({
      node: "head", contract: "bitragionCoronalArc",
      detail: "The plane through the ears misses the vault. Kept its usual fullness.",
    });
    return CROWN.usual;
  }
  const long = (share: number): number => {
    let last: AutoMovieVector3Tuple = ear;
    let sum: number = 0;
    for (const [cos, sin] of DIRECTIONS) {
      const next: AutoMovieVector3Tuple = skin(cos, sin, share);
      sum += AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(next, last));
      last = next;
    }
    return 2 * sum - arc;
  };
  const { least, most }: typeof CROWN = CROWN;
  const low = long(least);
  if (low === 0) return least;
  const high = long(most);
  if (high === 0) return most;
  if ((low < 0) !== (high < 0)) {
    let at: number = most;
    let miss = high;
    const chosen = AutoMovieGeometryMath.bracketedRoot((share) => {
      if (share === least) return low;
      if (share === most) return high;
      at = share;
      miss = long(share);
      return miss;
    }, least, most, CROWN.exact * precision);
    if (chosen !== at) miss = chosen === least ? low : chosen === most ? high : long(chosen);
    if (Math.abs(miss) > 1000 * HUMAN_SKIN_ACCURACY * precision)
      notes.push({
        node: "head", contract: "bitragionCoronalArc",
        detail: `The fitted vault misses the requested skin arc of ${arc} mm by ${miss} mm.`,
      });
    return chosen;
  }
  notes.push({
    node: "head", contract: "bitragionCoronalArc",
    detail: `The vault limits miss the requested skin arc of ${arc} mm by ${low} and ${high} mm. Kept the closer limit.`,
  });
  return Math.abs(low) <= Math.abs(high) ? least : most;
}

/** Equal angular intervals from the side to the median in the coronal section. */
const DIRECTIONS = Array.from({ length: CROWN.steps + 1 }, (_, i) => {
  const angle: number = Math.PI / 2 * i / CROWN.steps;
  return [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)] as const;
});

/**
 * Run the back of the median from an ellipse down in one hollow into a person's neck.
 *
 * Leave the ellipse where a parabola meets the nape with its own lean.
 * If that would take more of the way than `TUCKED`, leave there an
 * ellipse as much deeper as the parabola then needs. Where the nape lies
 * no farther ahead than the ellipse at once, a cubic with the same end
 * tangents stands for the parabola.
 *
 * @param apex Deepest point of the nape, as far as it was measured. The neck leads up to it from under its middle.
 * @returns How far ahead of its bone a section meets that line, the line itself by its height, the height of the hollow, and the
 *   person's neck with that hollow in its back.
 */
function runBack(
  oval: IOval,
  neck: IHumanNeck,
  apex: IApex,
  precision: number,
): Pick<IHumanHeadBack, "hollow" | "line" | "nape"> & { readonly behindAt: (
  frame: IHumanRigFrame,
) => number
} {
  const { up, high }: IOval = oval;
  const hindmost: number = oval.ahead - oval.deep;
  const { lean, foot, faded }: typeof NAPE = NAPE;
  // The tape below a low chin rises behind the neck. Leave the
  // measured nape alone. ESTIMATE: otherwise move its hollow up to
  // halfway from the usual place to the atlas, leaving the rest of
  // the rise for the occiput to turn without a ledge.
  const drop = apex.up === undefined && apex.ahead === undefined ? neck.chinDrop ?? 0 : 0;
  const hollow = NAPE.hollow + (2 - NAPE.hollow) * drop / 2;
  const [under, middle, over] = [hollow - lean, hollow, hollow + lean].map(
    (place) => neck.at(place, -90),
  ) as
    [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const [height, end]: [number, number] = [
    apex.up ?? middle[1],
    apex.ahead ?? middle[2],
  ];
  const shift: AutoMovieVector3Tuple = [0, height - middle[1], end - middle[2]];
  const fall: number = up - height;
  /** Way ahead of the hindmost point for each way down from it, on the usual ellipse. */
  const usual = (down: number): number => oval.deep *
    (1 -
    Math.sqrt(high * high - down * down) / high);
  const usualSlope = (down: number): number => oval.deep * down /
    (high *
    Math.sqrt(high * high - down * down));
  // Down from the hollow a nape leads back. Where it leads on ahead there is no hollow, and the line ends upright. So it does at a measured one.
  const last: number = apex.ahead === undefined && over[1] > under[1]
    ? Math.min(0, (under[2] - over[2]) / (over[1] - under[1]))
    : 0;
  const wanted: number = end - hindmost;
  /** Way ahead that the ellipse and the parabola from it reach together at the hollow. */
  const reached = (down: number): number => usual(down) + usualSlope(down) / 2 * (fall - down);
  const miss = (down: number): number => reached(down) + last / 2 * (fall - down) - wanted;
  // At fall itself a quadratic cannot change depth, and even a
  // coincident endpoint inherits the wrong slope. Reserve at least the
  // span of the neck tangent sample, or the entire intervening arc.
  const most: number = Math.max(0, Math.min(LEVEL * high, TUCKED * fall, fall - Math.abs(over[1] - under[1])));
  const lowMiss: number = miss(0);
  const highMiss: number = lowMiss >= 0 ? 0 : miss(most);
  const leave: number = lowMiss >= 0
    ? 0
    : highMiss <= 0
      ? most
      : AutoMovieGeometryMath.bracketedRoot(
          (down) => down === 0 ? lowMiss : down === most ? highMiss : miss(down),
          0,
          most,
          LEAVE_TOL * precision,
        );
  const deeper: number = leave === most && most > 0
    ? Math.max(1, (wanted - last / 2 * (fall - most)) / reached(most))
    : 1;
  const deep: number = deeper * oval.deep;
  const round = (down: number): number => deeper * usual(down);
  const slope = (down: number): number => deeper * usualSlope(down);
  const [start, span]: [number, number] = [round(leave), fall - leave];
  const rise: number = slope(leave) * span;
  const bend: number = rise + last * span - 2 * (wanted - start);
  // A measured depth is an extremum. Adding a smooth displacement
  // alone leaves the original neck slope there. Interpolate the actual
  // median depth from the foot of the transition to the measurement.
  // With zero end slope the cubic is monotone for initial slopes
  // between zero and three times the secant (factor its derivative).
  const measured = (): ((place: number) => number) => {
    const base = neck.at(faded, -90)[2];
    const run = hollow - faded;
    const depth = end - base;
    const slope = (neck.at(faded + lean, -90)[2] -
      neck.at(faded - lean, -90)[2]) /
      (2 *
      lean);
    const lead = AutoMovieGeometryMath.clamp(
      run * slope,
      Math.min(0, 3 * depth),
      Math.max(0, 3 * depth),
    );
    return (place) => {
      const t = (place - faded) / run;
      const rest = 1 - t;
      return end - rest * rest * ((1 + 2 * t) * depth - t * lead);
    };
  };
  const median = apex.ahead === undefined ? undefined : measured();
  /** The skin of the neck beside its back follows a measured hollow by the square of the way behind. */
  const nape: IHumanHeadBack["nape"] = (place, direction) => {
    const behind: number = Math.max(
      0,
      -AutoMovieGeometryMath.sin(direction * Math.PI / 180),
    );
    const point = neck.at(place, direction);
    const moved = AutoMovieGeometrySolidVector.add(
      point,
      AutoMovieGeometrySolidVector.scale(
        shift,
        behind * behind * AutoMovieGeometryUnitStepOperations.smoothstepBetween(faded, hollow, place),
      ),
    );
    if (!median || behind === 0 || place <= faded || place >= hollow)
      return moved;
    const centre = direction === -90 ? point : neck.at(place, -90);
    return [
      moved[0],
      moved[1],
      point[2] + behind * behind * (median(place) - centre[2]),
    ];
  };
  // The Hermite correction is zero at both ends and has zero
  // derivative at the ellipse. It vanishes for the quadratic fit.
  const between = (way: number): number => hindmost + start +
    way * rise + way * way * (wanted - start - rise + (way - 1) * bend);
  /** The neck from below up to the hollow at 0, and from there up to the ellipse at 1. */
  const at = (share: number): AutoMovieVector3Tuple =>
    share <= 0
      ? nape(hollow + share * (hollow - foot), -90)
      : [0, up - leave - (1 - share) * span, between(1 - share)];
  // The end of the nape is common to every station. Either limit
  // can be irrelevant when the frame already cuts the upper oval.
  const top = at(1);
  let bottom: AutoMovieVector3Tuple | undefined;
  const behindAt = (frame: IHumanRigFrame): number => {
    const { origin, along, front } = frame;
    const distance = (point: AutoMovieVector3Tuple): number =>
      along[1] * (point[1] - origin[1]) + along[2] * (point[2] - origin[2]);
    const topBeyond = distance(top);
    if (topBeyond <= 0) {
      const { middle, half } = cut(frame, { up, high, deep, ahead: hindmost + deep });
      return middle - half;
    }
    bottom ??= at(-1);
    const lowBeyond = distance(bottom);
    let point = bottom;
    if (lowBeyond < 0) {
      let last = -1;
      const share = AutoMovieGeometryMath.bracketedRoot((trial) => {
        if (trial === -1) return lowBeyond;
        if (trial === 1) return topBeyond;
        last = trial;
        point = at(trial);
        return distance(point);
      }, -1, 1, BACK_TOL * precision);
      if (last !== share) point = share === 1 ? top : share === -1 ? bottom : at(share);
    }
    return front[1] * (point[1] - origin[1]) + front[2] * (point[2] - origin[2]);
  };
  return {
    hollow: { place: hollow, up: height },
    nape,
    behindAt,
    line: (y) =>
      up - y <= leave
        ? hindmost + round(Math.max(0, up - y))
        : between(Math.min(1, (up - leave - y) / span)),
  };
}

/** Ellipse of the median plane, its middle and its halves in millimetres. */
interface IOval {
  readonly up: number;
  readonly ahead: number;
  readonly high: number;
  readonly deep: number;
}

/** A tape over the head from ear to ear: its length, and the notch over the tragus of the left ear. */
interface ITape {
  readonly arc: number;
  readonly ear: AutoMovieVector3Tuple;
  /** Distance ahead of the vault centre in units of its sagittal radius. */
  readonly plane: number;
}

/** Height and way ahead of the deepest point of the nape, where they were measured. */
interface IApex {
  readonly up?: number;
  readonly ahead?: number;
}

/** What a section's plane cuts from an ellipse: from the bone to the middle, and half of it. */
interface IChord {
  readonly middle: number;
  readonly half: number;
}

/** A plane beside the ellipse cuts nothing from it. Its half is 0 then. */
function cut(
  { origin, front }: IHumanRigFrame,
  { up, ahead, high, deep }: IOval,
): IChord {
  const [y, z]: [number, number] = [
    (origin[1] - up) / high,
    (origin[2] - ahead) / deep,
  ];
  const [rise, run]: [number, number] = [front[1] / high, front[2] / deep];
  const square: number = rise * rise + run * run;
  const middle: number = -(y * rise + z * run) / square;
  return {
    middle,
    half: Math.sqrt(Math.max(0, middle * middle - (y * y + z * z - 1) / square)),
  };
}
