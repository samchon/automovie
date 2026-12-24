import {
  AutoMovieGeometryNaturalSpline,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieGarmentWearer,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import type { IHumanSkinContour } from "./IHumanSkinContour";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";
import { refuseGarmentWearer } from "./refuseGarmentWearer";

/** A contour seen from a point of its plane, `x` to the left and `y` to the front. */
interface ITape {
  readonly contour: IHumanSkinContour;
  readonly flat: readonly IAutoMovieVector2[];
  readonly girth: number;
}

/** Axes of a cutting plane: to the left and to the front in it, and its normal. */
interface IPlane {
  readonly left: IAutoMovieVector3;
  readonly front: IAutoMovieVector3;
  readonly up: IAutoMovieVector3;
}

/** The prepared skin looks along `+X` with its right at `+Z`. */
const LEVEL: IPlane = {
  left: { x: 0, y: 0, z: -1 },
  front: { x: 1, y: 0, z: 0 },
  up: { x: 0, y: 1, z: 0 },
};

/**
 * clad-body's steps of a sweep, of a trace and of the shoulder arc, its two bands,
 * metres, and its levels of the lowest hip, the hip bone, the lowest rib and the
 * top of the bust in shares of the body height (`_slicer.py` `REGIONS` and
 * `WAIST_HEIGHT_PCT`).
 */
const CLAD = {
  sweep: 0.002,
  trace: 0.005,
  arc: 30,
  tape: 0.025,
  acromion: 0.015,
  hip: 0.46,
  hipBone: 0.54,
  ribs: 0.68,
  bust: 0.76,
} as const;

const hullOf = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");
const lengthOf = AutoMovieGeometryPlanarHull.prepareBoundaryLength("x", "y");

/** A landmark the skin does not show. */
class Missing extends Error {
  public constructor(
    public readonly path: string,
    reason: string,
  ) {
    super(reason);
  }
}

/**
 * Take a tailor's measures from a neutral prepared skin.
 *
 * The measures and their places are FreeSewing's
 * (freesewing/freesewing 8a8de5a271, MIT, `markdown/org/docs/measurements`). The
 * cuts, sweeps and traces that take them follow clad-body a2140a7455
 * (Apache-2.0), `clad_body/measure`: every girth is the hull of a plane cut
 * (`_slicer.py`), the crotch is the last level with two legs
 * (`measure_inseam`), and the functions named below. The waist, the chest and the
 * seat lie at the extremes FreeSewing describes, within clad-body's levels of the
 * bones that bound them.
 */
export function measureGarmentWearer(
  wearer: IAutoMovieGarmentWearer,
): Wearer.Result<Wearer.IMeasurement> {
  try {
    return { success: true, value: measure(wearer) };
  } catch (error) {
    if (!(error instanceof Missing)) throw error;
    return refuseGarmentWearer(error.path, null, error.message);
  }
}

function measure(wearer: IAutoMovieGarmentWearer): Wearer.IMeasurement {
  const cut = prepareHumanSkinContours(wearer);
  const joint = (name: AutoMovieHumanoidBone): IAutoMovieVector3 => {
    const found: IAutoMovieVector3 | undefined = wearer.joints[name];
    if (!found)
      throw new Missing(`joints.${name}`, "The measures stand on this joint.");
    return found;
  };
  // The registered chain goes straight from chest to neck. Retain the
  // intermediate pivot only when the source skeleton actually has it.
  const spine: IAutoMovieVector3[] = [
    joint("hips"),
    joint("spine"),
    joint("chest"),
    ...(wearer.joints.upperChest ? [wearer.joints.upperChest] : []),
    joint("neck"),
    joint("head"),
  ];
  const trunk = (y: number): IAutoMovieVector3 => follow(spine, y);
  const limb = (
    upper: "UpperArm" | "UpperLeg",
    lower: "LowerArm" | "LowerLeg",
  ): readonly ((y: number) => IAutoMovieVector3)[] =>
    (["left", "right"] as const).map((side) => {
      const line = [joint(`${side}${lower}`), joint(`${side}${upper}`)];
      return (y: number): IAutoMovieVector3 => follow(line, y);
    });
  const arms = limb("UpperArm", "LowerArm");
  const legs = limb("UpperLeg", "LowerLeg");

  /** The contour nearest each axis, all at one level. */
  const level = (
    y: number,
    ...axes: readonly ((y: number) => IAutoMovieVector3)[]
  ): ITape[] => {
    const contours: IHumanSkinContour[] = cut({ x: 0, y, z: 0 }, LEVEL.up);
    return axes.map((axis) => nearest(contours, axis(y), LEVEL));
  };

  /**
   * Keep both sides of the highest transition. Thighs may touch below the crotch, so
   * the levels run down. Only the joined side can carry the median tape.
   */
  const part = (
    path: string,
    from: number,
    to: number,
    ...axes: readonly ((y: number) => IAutoMovieVector3)[]
  ): { separate: number; joined: number } => {
    let last: number | null = null;
    for (let y: number = to - CLAD.sweep; y >= from; y -= CLAD.sweep) {
      const found = level(y, ...axes).map(({ contour }) => contour);
      if (new Set(found).size !== axes.length) last = y;
      else if (last === null) break;
      else return { separate: y, joined: last };
    }
    if (last === null)
      throw new Missing(path, "No joined contour lies between the limb stations.");
    throw new Missing(
      path,
      "The limbs do not stand apart from each other there.",
    );
  };
  const { separate: crotch, joined: bridge } = part(
    "crotch",
    Math.max(joint("leftLowerLeg").y, joint("rightLowerLeg").y),
    Math.min(joint("leftUpperLeg").y, joint("rightUpperLeg").y),
    ...legs,
  );
  const { separate: armpit } = part(
    "armpit",
    Math.max(joint("leftLowerArm").y, joint("rightLowerArm").y),
    Math.min(joint("leftUpperArm").y, joint("rightUpperArm").y),
    trunk,
    ...arms,
  );

  /** The level between two others where the trunk's contour scores highest. */
  const peak = (
    path: string,
    from: number,
    to: number,
    score: (y: number) => number,
  ): number => {
    let best: { readonly y: number; readonly score: number } | null = null;
    for (let y: number = from + CLAD.sweep; y < to; y += CLAD.sweep) {
      const value: number = score(y);
      if (!best || value > best.score) best = { y, score: value };
    }
    if (!best)
      throw new Missing(path, "The skin leaves no level to measure there.");
    return best.y;
  };
  const girth = (y: number): number => level(y, trunk)[0]!.girth;

  let floor: number = Infinity;
  let crown: number = -Infinity;
  for (let i: number = 1; i < wearer.positions.length; i += 3) {
    floor = Math.min(floor, wearer.positions[i]!);
    crown = Math.max(crown, wearer.positions[i]!);
  }
  const share = (part: number): number => floor + part * (crown - floor);
  // "Around the fullest part of your bum" and "your chest at the fullest part", as
  // `mhr.py` finds both on a skin that marks neither: the greatest girth of
  // `REGIONS` "hip" above the legs and "bust" below the arms.
  const seat: number = peak(
    "seat",
    Math.max(crotch, share(CLAD.hip)),
    share(CLAD.hipBone),
    girth,
  );
  // "Around the narrowest part of your waist", between the hip bone and the ribs.
  const waist: number = peak(
    "waist",
    share(CLAD.hipBone),
    share(CLAD.ribs),
    (y) => -girth(y),
  );
  const chest: number = peak(
    "chest",
    share(CLAD.ribs),
    Math.min(armpit, share(CLAD.bust)),
    girth,
  );
  // The top hip girth of ISO 8559-1 5.3.12, between the waist and the hip.
  const hips: number = (waist + seat) / 2;
  // `_circumferences.py` `measure_thigh`. No tape goes around one of two thighs that
  // the cut shows as joined.
  const thigh = (y: number): number => {
    const [one, other] = level(y, ...legs);
    return one!.contour === other!.contour
      ? -Infinity
      : (one!.girth + other!.girth) / 2;
  };
  const upperLeg: number = peak(
    "upperLeg",
    Math.max(joint("leftLowerLeg").y, joint("rightLowerLeg").y),
    crotch,
    thigh,
  );

  const { neck, shoulder, slope, high } = measureShoulders(
    wearer,
    joint,
    trunk,
    cut,
    level,
  );
  const seam = traceCrossSeam(trunk, level, waist, bridge);
  const belt: ITape = level(waist, trunk)[0]!;
  const middle = (axis: "x" | "y"): number => {
    const values: number[] = belt.flat.map((point) => point[axis]);
    return (Math.min(...values) + Math.max(...values)) / 2;
  };
  const centre: IAutoMovieVector3 = trunk(waist);
  const side: number = centre.x + middle("y");
  const back = (y: number): number => arcBehind(
    level(y, trunk)[0]!,
    side - trunk(y).x,
  );
  return {
    waist: { x: side, y: waist, z: centre.z - middle("x") },
    measures: {
      waist: belt.girth,
      waistBack: back(waist),
      hips: girth(hips),
      seat: girth(seat),
      seatBack: back(seat),
      upperLeg: thigh(upperLeg),
      chest: girth(chest),
      neck,
      shoulderToShoulder: shoulder,
      shoulderSlope: slope,
      hpsToBust: high - chest,
      hpsToWaistBack: high - waist,
      waistToArmpit: armpit - waist,
      waistToHips: waist - hips,
      waistToSeat: waist - seat,
      waistToSeatSide: traceSide(trunk, level, waist, seat),
      waistToUpperLeg: waist - upperLeg,
      crossSeam: seam.front + seam.back,
      crossSeamFront: seam.front,
    },
  };
}

/** The neck, the side neck points and the tape from shoulder to shoulder. */
function measureShoulders(
  wearer: IAutoMovieGarmentWearer,
  joint: (name: AutoMovieHumanoidBone) => IAutoMovieVector3,
  trunk: (y: number) => IAutoMovieVector3,
  cut: ReturnType<typeof prepareHumanSkinContours>,
  level: (y: number, axis: (y: number) => IAutoMovieVector3) => ITape[],
): {
  readonly neck: number;
  readonly shoulder: number;
  readonly slope: number;
  readonly high: number;
} {
  const base: IAutoMovieVector3 = joint("neck");
  const head: IAutoMovieVector3 = joint("head");
  // `_circumferences.py` `_measure_neck_perpendicular`, at the middle of the neck.
  const up: IAutoMovieVector3 = V.normalize(V.subtract(head, base));
  const left: IAutoMovieVector3 =
    V.normalize(V.addScaled(LEVEL.left, up, -V.dot(LEVEL.left, up)));
  const plane: IPlane = { up, left, front: V.cross(left, up) };
  const middle: IAutoMovieVector3 = V.scale(V.add(base, head), 0.5);
  const neck: number = nearest(cut(middle, up), middle, plane).girth;

  // `_lengths.py` `c7_surface_point` and `find_side_neck_point`.
  const collar: ITape = level(base.y, trunk)[0]!;
  const back: number = Math.min(...crossings(collar, 0));
  const lateral: number[] = collar.flat.map(({ x }) => x);
  const sides = [Math.max(...lateral), Math.min(...lateral)] as const;

  const tips = (["left", "right"] as const).map((side) =>
    acromion(
      wearer,
      joint(`${side}UpperArm`),
      joint(`${side}LowerArm`),
      side === "left" ? 1 : -1,
    ),
  );
  // `_lengths.py` `_shoulder_arc_polyline`, through the skin over the seventh cervical vertebra.
  const way: readonly IAutoMovieVector3[] =
    [tips[1]!, { x: trunk(base.y).x + back, y: base.y, z: base.z }, tips[0]!];
  const marks: number[] = [0];
  for (let i: number = 1; i < way.length; ++i)
    marks.push(marks[i - 1]! + V.distance(way[i]!, way[i - 1]!));
  const splines: IAutoMovieNaturalCubicSpline[] = (["x", "y", "z"] as const).map(
    (axis) =>
      AutoMovieGeometryNaturalSpline.create(
        marks,
        way.map((point) => point[axis]),
      ),
  );
  let shoulder: number = 0;
  let prior: number[] | null = null;
  for (let i: number = 0; i < CLAD.arc; ++i) {
    const at: number = marks[2]! * i / (CLAD.arc - 1);
    const next: number[] = splines.map((one) =>
      AutoMovieGeometryNaturalSpline.evaluate(one, at),
    );
    if (prior)
      shoulder +=
        Math.hypot(...next.map((value, axis) => value - prior![axis]!));
    prior = next;
  }

  // "The angle at which your shoulder line slopes downward", of both sides.
  const slope: number = tips.reduce((sum, tip, i): number => {
    const out: number = Math.abs(base.z - tip.z) - Math.abs(sides[i]!);
    return sum + Math.atan2(base.y - tip.y, out) * 90 / Math.PI;
  }, 0);
  return { neck, shoulder, slope, high: base.y };
}

/**
 * The shoulder tip: the highest skin around the ray from the shoulder joint
 * straight out across the upper arm.
 *
 * clad-body a2140a7455, `clad_body/measure/anny.py` `_detect_acromion_iso`. Its
 * mask of the arm's vertices has nothing left to remove on the outer side.
 */
function acromion(
  { positions }: IAutoMovieGarmentWearer,
  ball: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
  side: 1 | -1,
): IAutoMovieVector3 {
  const arm: IAutoMovieVector3 = V.normalize(V.subtract(elbow, ball));
  const out: IAutoMovieVector3 = V.scale(LEVEL.left, side);
  const ray: IAutoMovieVector3 = V.normalize(
    V.addScaled(out, arm, -V.dot(out, arm)),
  );
  let best: IAutoMovieVector3 | null = null;
  for (let i: number = 0; i < positions.length; i += 3) {
    const point: IAutoMovieVector3 =
      { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
    const along: number = V.dot(V.subtract(point, ball), ray);
    if (along > 0 && V.distance(point, V.addScaled(ball, ray, along)) < CLAD.acromion &&
        (!best || point.y > best.y)) best = point;
  }
  if (!best)
    throw new Missing("shoulder", "No skin lies beside the shoulder joint.");
  return best;
}

/**
 * The tape from the front waist between the legs to the back waist.
 *
 * clad-body a2140a7455, `clad_body/measure/_lengths.py` `measure_crotch_length`:
 * the front on the median plane, the back as the mean of both edges of a tape 5
 * cm wide that bridges the cleft, joined at the lowest level above the legs.
 *
 * The source joins them midway between the ends of both tapes. The end of the wide
 * one lies on the buttocks, which would move the fork behind the legs. Both tapes
 * end here where the skin of the median plane does, in the middle between the legs.
 */
function traceCrossSeam(
  trunk: (y: number) => IAutoMovieVector3,
  level: (y: number, axis: (y: number) => IAutoMovieVector3) => ITape[],
  waist: number,
  bridge: number,
): { readonly front: number; readonly back: number } {
  const levels: number[] = [];
  for (let y: number = waist; y > bridge; y -= CLAD.trace) levels.push(y);
  levels.push(bridge);
  const traces = levels.map((y) => {
    const tape: ITape = level(y, trunk)[0]!;
    const base: number = trunk(y).x;
    return {
      y,
      front: base + Math.max(...crossings(tape, 0)),
      back: base + (Math.min(...crossings(tape, CLAD.tape)) +
        Math.min(...crossings(tape, -CLAD.tape))) / 2,
    };
  });
  const under: number[] = crossings(level(bridge, trunk)[0]!, 0);
  const fork: number = trunk(bridge).x +
    (Math.min(...under) +
    Math.max(...under)) / 2;
  traces[traces.length - 1] = { y: bridge, front: fork, back: fork };
  const run = (side: "front" | "back"): number => traces.slice(1).reduce((
    sum,
    one,
    i,
  ) =>
    sum + Math.hypot(one[side] - traces[i]![side], one.y - traces[i]!.y), 0);
  return { front: run("front"), back: run("back") };
}

/** The way down both sides of the trunk as they show from the front, their mean, by the levels of the cross seam. */
function traceSide(
  trunk: (y: number) => IAutoMovieVector3,
  level: (y: number, axis: (y: number) => IAutoMovieVector3) => ITape[],
  from: number,
  to: number,
): number {
  let length: number = 0;
  let prior: { y: number; left: number; right: number } | undefined;
  for (let y: number = from;; y = Math.max(to, y - CLAD.trace)) {
    const across: number[] = level(y, trunk)[0]!.flat.map(
      ({ x }) => x - trunk(y).z,
    );
    const next = { y, left: Math.max(...across), right: Math.min(...across) };
    if (prior) length += (Math.hypot(next.left - prior.left, next.y - prior.y) +
      Math.hypot(next.right - prior.right, next.y - prior.y)) / 2;
    if (y === to) return length;
    prior = next;
  }
}

/** How much of a taut tape lies behind an upright plane across the body. */
function arcBehind({ flat }: ITape, front: number): number {
  const hull: IAutoMovieVector2[] = hullOf(flat);
  return hull.reduce((sum, a, i) => {
    const b: IAutoMovieVector2 = hull[(i + 1) % hull.length]!;
    const [low, high]: [number, number] = [
      Math.min(a.y, b.y),
      Math.max(a.y, b.y),
    ];
    const share: number = high <= front
      ? 1
      : low >= front
        ? 0
        : (front - low) / (high - low);
    return sum + share * Math.hypot(b.x - a.x, b.y - a.y);
  }, 0);
}

/** Where a contour crosses the upright plane at a distance to the left, towards the front. */
function crossings({ contour, flat }: ITape, left: number): number[] {
  const found: number[] = contour.chords.flatMap(([i, j]) => {
    const a: IAutoMovieVector2 = flat[i]!;
    const b: IAutoMovieVector2 = flat[j]!;
    return a.x < left === b.x < left
      ? []
      : [a.y + (left - a.x) / (b.x - a.x) * (b.y - a.y)];
  });
  if (!found.length)
    throw new Missing("section", "The skin does not reach the measuring plane.");
  return found;
}

/**
 * The contour around a point, or else the one whose hull lies nearest, as clad-body's
 * `_perpendicular_limb_contour` picks it. A joint line runs inside its own limb. Skin
 * that touches in a fold leaves crumbs, whose centres can lie nearer than the limb's.
 */
function nearest(
  contours: readonly IHumanSkinContour[],
  point: IAutoMovieVector3,
  plane: IPlane,
): ITape {
  let best: ITape | null = null;
  let least: number = Infinity;
  for (const contour of contours) {
    const flat: IAutoMovieVector2[] = contour.points.map((one) => {
      const delta: IAutoMovieVector3 = V.subtract(one, point);
      return { x: V.dot(delta, plane.left), y: V.dot(delta, plane.front) };
    });
    const hull: IAutoMovieVector2[] = hullOf(flat);
    const mean = (axis: "x" | "y"): number =>
      hull.reduce((sum, one) => sum + one[axis], 0) / hull.length;
    const turns: number[] = hull.map((a, i): number => {
      const b: IAutoMovieVector2 = hull[(i + 1) % hull.length]!;
      return a.x * b.y - a.y * b.x;
    });
    const around: boolean = turns.every((turn) => turn > 0) ||
      turns.every((
      turn,
    ) => turn < 0);
    // Contours that lie one in another are told apart by the outer one's girth.
    const distance: number = around
      ? -lengthOf(hull)
      : Math.hypot(mean("x"), mean("y"));
    if (distance >= least) continue;
    least = distance;
    best = { contour, flat, girth: lengthOf(hull) };
  }
  if (!best)
    throw new Missing("section", "The skin has no section at this level.");
  return best;
}

/** The point of an upward line of joints at a level, held straight past its ends. */
function follow(
  line: readonly IAutoMovieVector3[],
  y: number,
): IAutoMovieVector3 {
  let i: number = 1;
  while (i < line.length - 1 && line[i]!.y < y) ++i;
  const a: IAutoMovieVector3 = line[i - 1]!;
  const b: IAutoMovieVector3 = line[i]!;
  const t: number = (y - a.y) / (b.y - a.y);
  return { x: a.x + t * (b.x - a.x), y, z: a.z + t * (b.z - a.z) };
}
