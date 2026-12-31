import {
  AutoMovieGeometryMath,
  AutoMovieGeometryNaturalSpline,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { HUMAN_LUMBAR_SHARE } from "../kinematics/skeleton-law/HUMAN_LUMBAR_SHARE";
import { HUMAN_SKIN_PLANE } from "./HUMAN_SKIN_PLANE";
import type { IHumanSkinContour } from "./IHumanSkinContour";
import type { IHumanSkinPlane } from "./IHumanSkinPlane";
import type { IHumanSkinTape } from "./IHumanSkinTape";
import { findHumanSkinTape } from "./findHumanSkinTape";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";
import { refuseGarmentWearer } from "./refuseGarmentWearer";

/**
 * clad-body's steps of a sweep, of a trace and of the shoulder arc, and half the
 * breadth of its tape, which is the same tape for every person, metres. The radius
 * around the ray at the shoulder and the way that a tape takes free over the top of the
 * shoulder are shares of the distance between both shoulder joints: clad-body's 15 mm
 * and 5 cm on an adult.
 */
const CLAD = {
  sweep: 0.002,
  trace: 0.005,
  arc: 30,
  tape: 0.025,
  acromion: 0.04,
  shoulderCap: 2 / 15,
} as const;

const hullOf = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");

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
 * The measures and their places are FreeSewing's. The cuts, sweeps and traces that take
 * them follow clad-body: every girth is the hull of a plane cut, and the crotch is the last
 * level with two legs. The waist, the chest and the seat lie at the extremes FreeSewing
 * describes, between the levels of the bones that bound them. The joints give these levels,
 * so long legs or a child's shares do not move the waist. A person's measures are those of
 * the neutral stance in any pose.
 *
 * The hip bone's crest stands midway between the pelvis and the first joint above it.
 * The lowest rib stands where the lumbar spine ends.
 */
export function measureGarmentWearer(
  wearer: IAutoMovieGarmentWearer,
  cut: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours(wearer),
): AutoMovieHumanGarmentWearer.Result<AutoMovieHumanGarmentWearer.IMeasurement> {
  try {
    return { success: true, value: measure(wearer, cut) };
  } catch (error) {
    if (!(error instanceof Missing)) throw error;
    return refuseGarmentWearer(error.path, null, error.message);
  }
}

function measure(
  wearer: IAutoMovieGarmentWearer,
  cut: ReturnType<typeof prepareHumanSkinContours>,
): AutoMovieHumanGarmentWearer.IMeasurement {
  const joint = (name: string): IAutoMovieVector3 => {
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

  // The sweeps, the girths and the traces come back to the same levels.
  const levels: Map<number, IHumanSkinContour[]> = new Map();
  const tapes: Map<(y: number) => IAutoMovieVector3, Map<number, IHumanSkinTape>> =
    new Map(
      [trunk, ...arms, ...legs].map((axis) => [
        axis,
        new Map<number, IHumanSkinTape>(),
      ]),
    );

  /** The contour nearest each axis, all at one level. */
  const level = (
    y: number,
    ...axes: readonly ((y: number) => IAutoMovieVector3)[]
  ): IHumanSkinTape[] => axes.map((axis) => {
    const known: Map<number, IHumanSkinTape> = tapes.get(axis)!;
    const prior: IHumanSkinTape | undefined = known.get(y);
    if (prior) return prior;
    let contours: IHumanSkinContour[] | undefined = levels.get(y);
    if (!contours)
      levels.set(y, contours = cut({ x: 0, y, z: 0 }, HUMAN_SKIN_PLANE.up));
    const tape: IHumanSkinTape = nearest(contours, axis(y), HUMAN_SKIN_PLANE);
    known.set(y, tape);
    return tape;
  });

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

  /** The levels between two others, upwards. */
  const between = (from: number, to: number): number[] => {
    const levels: number[] = [];
    for (let y: number = from +
      CLAD.sweep; y < to; y += CLAD.sweep)
      levels.push(y);
    return levels;
  };

  /** The level with the highest score. One that has nothing to measure, with null for a score, cannot win. */
  const peak = (
    path: string,
    levels: readonly number[],
    score: (y: number) => number | null,
  ): { readonly y: number; readonly score: number } => {
    let best: { readonly y: number; readonly score: number } | null = null;
    for (const y of levels) {
      const value: number | null = score(y);
      if (value !== null && (!best ||
        value > best.score))
        best = { y, score: value };
    }
    if (!best)
      throw new Missing(path, "The skin leaves no level to measure there.");
    return best;
  };
  const girth = (y: number): number => level(y, trunk)[0]!.girth;

  const { y: pelvis } = joint("hips");
  const crest: number = (pelvis + joint("spine").y) / 2;
  const ribs: number = pelvis + HUMAN_LUMBAR_SHARE * (joint("neck").y - pelvis);
  /** How far the trunk stands out in front (1) or behind (-1) at a level. */
  const out = (y: number, face: 1 | -1): number =>
    face * trunk(y).x + Math.max(...level(y, trunk)[0]!.flat.map((point) => face * point.y));
  // "Around the fullest part of your bum", above the legs: the level of its most prominent point
  // (ISO 8559-1). The girth itself can go on growing towards a belly.
  const seat: number = peak("seat", between(crotch, crest), (y) => out(y, -1)).y;
  // "Around the narrowest part of your waist", between the hip bone and the ribs.
  const waist: number = peak("waist", between(crest, ribs), (y) => -girth(y)).y;
  // "Your chest at the fullest part" is the level of the bust points (ISO 8559-1). The girth
  // itself can go on growing towards the arms, and a chest that leans back or stands over a belly
  // comes forward all the way down. The bust stands out farthest beyond the straight line between
  // both ends of the chest.
  const bust: readonly number[] = between(ribs, armpit);
  const [low, high]: readonly [number, number] = [bust[0] ?? ribs, bust.at(-1) ?? armpit];
  const lean: number = high > low ? (out(high, 1) - out(low, 1)) / (high - low) : 0;
  const chest: number = peak("chest", bust, (y) => out(y, 1) - lean * (y - low)).y;
  // The top hip girth of ISO 8559-1 5.3.12, between the waist and the hip.
  const hips: number = (waist + seat) / 2;
  // No tape goes around one of two thighs that the cut shows as joined.
  const thigh = (y: number): number | null => {
    const [one, other] = level(y, ...legs);
    return one!.contour === other!.contour
      ? null
      : (one!.girth + other!.girth) / 2;
  };
  // The legs stand apart at the crotch, even where they touch all the way down.
  const upperLeg = peak("upperLeg", [
    ...between(Math.max(joint("leftLowerLeg").y, joint("rightLowerLeg").y), crotch),
    crotch,
  ], thigh);

  const { neck, shoulder, slope, sides, tips } = measureShoulders(
    joint,
    trunk,
    cut,
    level,
  );
  const down = traceFromShoulder(
    trunk,
    level,
    sides,
    tips,
    CLAD.shoulderCap * AutoMovieGeometryVector3.distance(joint("leftUpperArm"), joint("rightUpperArm")),
    armpit,
    chest,
    waist,
  );
  const seam = traceCrossSeam(trunk, level, waist, bridge);
  const belt: IHumanSkinTape = level(waist, trunk)[0]!;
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
      upperLeg: upperLeg.score,
      chest: girth(chest),
      neck,
      shoulderToShoulder: shoulder,
      shoulderSlope: slope,
      shoulderSlopeFront: down.slopes.front,
      shoulderSlopeBack: down.slopes.back,
      hpsToBust: down.bust,
      hpsToWaistFront: down.front,
      hpsToWaistBack: down.back,
      waistToArmpit: armpit - waist,
      waistToHips: waist - hips,
      waistToSeat: waist - seat,
      waistToSeatSide: traceSide(trunk, level, waist, seat),
      waistToUpperLeg: waist - upperLeg.y,
      crossSeam: seam.front + seam.back,
      crossSeamFront: seam.front,
    },
  };
}

/** The neck, the side neck points and the tape from shoulder to shoulder. */
function measureShoulders(
  joint: (name: string) => IAutoMovieVector3,
  trunk: (y: number) => IAutoMovieVector3,
  cut: ReturnType<typeof prepareHumanSkinContours>,
  level: (y: number, axis: (y: number) => IAutoMovieVector3) => IHumanSkinTape[],
): {
  readonly neck: number;
  readonly shoulder: number;
  readonly slope: number;
  readonly sides: readonly IAutoMovieVector3[];
  readonly tips: readonly IAutoMovieVector3[];
} {
  const base: IAutoMovieVector3 = joint("neck");
  const head: IAutoMovieVector3 = joint("head");
  // Square to the neck, at its middle.
  const up: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(head, base));
  const left: IAutoMovieVector3 =
    AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.addScaled(HUMAN_SKIN_PLANE.left, up, -AutoMovieGeometryVector3.dot(HUMAN_SKIN_PLANE.left, up)),
    );
  const plane: IHumanSkinPlane = { up, left, front: AutoMovieGeometryVector3.cross(left, up) };
  const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(base, head), 0.5);
  const neck: number = nearest(cut(middle, up), middle, plane).girth;

  // The skin over the seventh cervical vertebra and the side neck points.
  const collar: IHumanSkinTape = level(base.y, trunk)[0]!;
  const back: number = Math.min(...crossings(collar, 0));
  const sides: IAutoMovieVector2[] = [1, -1].map((side) =>
    collar.flat.reduce((best, one) => side * one.x > side * best.x ? one : best),
  );

  const around: number = CLAD.acromion *
    AutoMovieGeometryVector3.distance(joint("leftUpperArm"), joint("rightUpperArm"));
  const searches = (["left", "right"] as const).map((side) =>
    acromion(
      joint(`${side}UpperArm`),
      joint(`${side}LowerArm`),
      side === "left" ? 1 : -1,
      around,
      cut,
    ),
  );
  cut.visit((point) => {
    searches[0]!.take(point);
    searches[1]!.take(point);
  });
  const tips = searches.map(({ tip }) => tip());
  // The shoulder arc, through the skin over the seventh cervical vertebra.
  const way: readonly IAutoMovieVector3[] =
    [tips[1]!, { x: trunk(base.y).x + back, y: base.y, z: base.z }, tips[0]!];
  const marks: number[] = [0];
  for (let i: number = 1; i < way.length; ++i)
    marks.push(marks[i - 1]! + AutoMovieGeometryVector3.distance(way[i]!, way[i - 1]!));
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
      shoulder += AutoMovieGeometryMath.hypot(
        next[0]! - prior[0]!, next[1]! - prior[1]!, next[2]! - prior[2]!,
      );
    prior = next;
  }

  // "The angle at which your shoulder line slopes downward", of both sides.
  const slope: number = tips.reduce((sum, tip, i): number => {
    const out: number = Math.abs(base.z - tip.z) - Math.abs(sides[i]!.x);
    return sum + AutoMovieGeometryMath.atan2(base.y - tip.y, out) * 90 / Math.PI;
  }, 0);
  return {
    neck,
    shoulder,
    slope,
    sides: sides.map(({ x, y }) => ({
      x: base.x + y,
      y: base.y,
      z: base.z - x,
    })),
    tips,
  };
}

/**
 * Taut tapes from the shoulders down the front and the back, the mean of both sides.
 *
 * clad-body's shirt length: free over the top of the shoulder, then the hull of the outermost skin
 * across the breadth of the tape at each level. In front the tape falls straight from the
 * foremost skin on, as ISO 8559-1 leads it from the bust point to the level of the waist.
 *
 * The slope of a shoulder in flat cloth follows from three lengths, as a triangle does: along the shoulder, and from both of
 * its ends down to the point that lies under the side of the neck at the level of the armpit. Cloth cut to them reaches over
 * the face without a stretch, whether the shoulder falls or gets less deep towards its tip.
 */
function traceFromShoulder(
  trunk: (y: number) => IAutoMovieVector3,
  level: (y: number, axis: (y: number) => IAutoMovieVector3) => IHumanSkinTape[],
  sides: readonly IAutoMovieVector3[],
  tips: readonly IAutoMovieVector3[],
  free: number,
  armpit: number,
  chest: number,
  waist: number,
): {
  readonly bust: number;
  readonly front: number;
  readonly back: number;
  readonly slopes: { readonly front: number; readonly back: number };
} {
  const levels: number[] = [armpit, chest, waist];
  for (let y: number = sides[0]!.y -
    free; y > waist; y -= CLAD.trace)
    levels.push(y);
  levels.sort((a, b) => b - a);
  /** A tape in the upright plane from a place on the shoulder to a level, where it ends so far to the side. */
  const lay = (
    face: 1 | -1,
    side: IAutoMovieVector3,
    to: number,
    neck: IAutoMovieVector3,
  ): number => {
    const aside: number = (neck.z - side.z) / (side.y - to);
    const slant: number = AutoMovieGeometryMath.hypot(1, aside);
    // Along the diagonal the gap below the shoulder grows from zero at
    // the tip to the whole neck-to-armpit drop. The first contact lies
    // at this fraction of the diagonal, usually between two trace levels.
    const contact: number = neck === side
      ? side.y - free
      : side.y - (side.y - to) * (free / (neck.y - to));
    // The way down and the way out of each point that the tape rests on.
    const tape: IAutoMovieVector2[] = [{ x: 0, y: face * side.x }];
    let foremost: number = -Infinity;
    function rest(y: number): void {
      const skin: IHumanSkinTape = level(y, trunk)[0]!;
      const across: number = trunk(y).z - side.z - aside * (side.y - y);
      const out: number = face * trunk(y).x + Math.max(...[
        ...crossings(skin, across),
        ...skin.flat.filter(({ x }) => Math.abs(x - across) <= CLAD.tape).map((
          point,
        ) => point.y),
      ].map((depth) => face * depth));
      foremost = Math.max(foremost, out);
      const next: IAutoMovieVector2 = {
        x: slant * (side.y - y),
        y: face === 1 ? foremost : out,
      };
      while (tape.length > 1) {
        const [a, b]: IAutoMovieVector2[] = tape.slice(-2);
        if ((b!.y -
          a!.y) * (next.x -
          a!.x) > (next.y -
          a!.y) * (b!.x -
          a!.x))
          break;
        tape.pop();
      }
      tape.push(next);
    }
    if (contact > to) rest(contact);
    for (const y of levels) if (y > to && y < contact) rest(y);
    rest(to);
    return tape.slice(1).reduce((length, one, i) =>
      length + AutoMovieGeometryMath.hypot(one.x - tape[i]!.x, one.y - tape[i]!.y), 0);
  };
  const mean = (
    of: (side: IAutoMovieVector3, index: number) => number,
  ): number =>
    sides.reduce((sum, side, i) => sum + of(side, i), 0) / sides.length;
  const run = (face: 1 | -1, to: number): number => mean((side) =>
    lay(face, side, to, side),
  );
  /**
   * Degrees by which the side along the shoulder falls. The triangle gives them from square to the tape under the neck. That
   * tape leans in flat cloth, because what of it lies on top of the shoulder is laid out square to the falling shoulder.
   */
  const slope = (face: 1 | -1): number => mean((side, i) => {
    const seam: number = AutoMovieGeometryVector3.distance(side, tips[i]!);
    const down: number = lay(face, side, armpit, side);
    const over: number = lay(face, tips[i]!, armpit, side);
    const fall: number = AutoMovieGeometryMath.asin((down * down + seam * seam - over * over) / (2 * down * seam));
    // The sine of the lean is this share of the sine of the whole slope.
    const share: number = 1 - (side.y - armpit) / down;
    return AutoMovieGeometryMath.degrees(
      fall + AutoMovieGeometryMath.atan2(share * AutoMovieGeometryMath.sin(fall), 1 - share * AutoMovieGeometryMath.cos(fall)),
    );
  });
  return {
    bust: run(1, chest),
    front: run(1, waist),
    back: run(-1, waist),
    slopes: { front: slope(1), back: slope(-1) },
  };
}

/**
 * The shoulder tip: the highest skin around the ray from the shoulder joint
 * straight out across the upper arm.
 *
 * clad-body finds the acromion so. Its mask of the arm's vertices has nothing left to
 * remove on the outer side.
 */
function acromion(
  ball: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
  side: 1 | -1,
  radius: number,
  cut: ReturnType<typeof prepareHumanSkinContours>,
): { take(point: IAutoMovieVector3): void; tip(): IAutoMovieVector3 } {
  const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(elbow, ball));
  const out: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(HUMAN_SKIN_PLANE.left, side);
  const ray: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.addScaled(out, arm, -AutoMovieGeometryVector3.dot(out, arm)),
  );
  let best: IAutoMovieVector3 | null = null;
  let offset = radius;
  let reach = 0;
  return {
    take(point): void {
      if (best && point.y < best.y) return;
      const along = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(point, ball), ray);
      if (along <= 0) return;
      const distance = AutoMovieGeometryVector3.distance(point, AutoMovieGeometryVector3.addScaled(ball, ray, along));
      if (!(distance < radius)) return;
      // On a level crest prefer the ray, then the outer tip. Resolve a
      // symmetric pair in body coordinates so triangle order has no say.
      if (best && point.y === best.y) {
        const order = distance - offset || reach - along ||
          point.x - best.x || side * (best.z - point.z);
        if (order >= 0) return;
      }
      best = point;
      offset = distance;
      reach = along;
    },
    tip(): IAutoMovieVector3 {
      if (best) return best;
      // A coarse shoulder can straddle the entire search cylinder. Cut
      // perpendicular to the arm and take the outer skin on the ray itself.
      const tape: IHumanSkinTape | null = findHumanSkinTape(cut(ball, arm), ball, {
        up: arm, left: AutoMovieGeometryVector3.cross(arm, ray), front: ray,
      });
      if (tape) {
        const distance: number = Math.max(...intersections(tape, 0));
        if (distance > 0) return AutoMovieGeometryVector3.addScaled(ball, ray, distance);
      }
      throw new Missing("shoulder", "No skin lies beside the shoulder joint.");
    },
  };
}

/**
 * The tape from the front waist between the legs to the back waist.
 *
 * The crotch length as clad-body takes it: the front on the median plane, the back as the
 * mean of both edges of a tape 5 cm wide that bridges the cleft, joined at the lowest level
 * above the legs.
 *
 * The source joins them midway between the ends of both tapes. The end of the wide
 * one lies on the buttocks, which would move the fork behind the legs. Both tapes
 * end here where the skin of the median plane does, in the middle between the legs.
 */
function traceCrossSeam(
  trunk: (y: number) => IAutoMovieVector3,
  level: (y: number, axis: (y: number) => IAutoMovieVector3) => IHumanSkinTape[],
  waist: number,
  bridge: number,
): { readonly front: number; readonly back: number } {
  const levels: number[] = [];
  for (let y: number = waist; y > bridge; y -= CLAD.trace) levels.push(y);
  levels.push(bridge);
  const traces = levels.map((y) => {
    const tape: IHumanSkinTape = level(y, trunk)[0]!;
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
    sum + AutoMovieGeometryMath.hypot(one[side] - traces[i]![side], one.y - traces[i]!.y), 0);
  return { front: run("front"), back: run("back") };
}

/** The way down both sides of the trunk as they show from the front, their mean, by the levels of the cross seam. */
function traceSide(
  trunk: (y: number) => IAutoMovieVector3,
  level: (y: number, axis: (y: number) => IAutoMovieVector3) => IHumanSkinTape[],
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
    if (prior) length += (AutoMovieGeometryMath.hypot(next.left - prior.left, next.y - prior.y) +
      AutoMovieGeometryMath.hypot(next.right - prior.right, next.y - prior.y)) / 2;
    if (y === to) return length;
    prior = next;
  }
}

/** How much of a taut tape lies behind an upright plane across the body. */
function arcBehind({ flat }: IHumanSkinTape, front: number): number {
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
    return sum + share * AutoMovieGeometryMath.hypot(b.x - a.x, b.y - a.y);
  }, 0);
}

/** Where a contour crosses the upright plane at a distance to the left, towards the front. */
function intersections({ contour, flat }: IHumanSkinTape, left: number): number[] {
  return contour.chords.flatMap(([i, j]) => {
    const a: IAutoMovieVector2 = flat[i]!;
    const b: IAutoMovieVector2 = flat[j]!;
    return a.x < left === b.x < left
      ? []
      : [a.y + (left - a.x) / (b.x - a.x) * (b.y - a.y)];
  });
}

function crossings(tape: IHumanSkinTape, left: number): number[] {
  const found: number[] = intersections(tape, left);
  if (!found.length)
    throw new Missing("section", "The skin does not reach the measuring plane.");
  return found;
}

/** The tape around a point of a limb or the trunk. */
function nearest(
  ...given: Parameters<typeof findHumanSkinTape>
): IHumanSkinTape {
  const found: IHumanSkinTape | null = findHumanSkinTape(...given);
  if (!found)
    throw new Missing("section", "The skin has no section at this level.");
  return found;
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
