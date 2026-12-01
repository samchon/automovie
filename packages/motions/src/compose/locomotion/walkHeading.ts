import { AutoMovieEngineKeyframeSearch, AutoMovieEngineMath } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * How far a walk's footprint may turn, from the foot's own last footprint and
 * from the line to its hip, so the walk takes a turn the way the legs can
 * (`walkSteps`).
 *
 * A body that sets off toward a way behind it turns about over its first
 * footfalls: each foot turns at most `STEP` of the turn's amplitude from its
 * own last footprint, the yaw a foot turns in one swing of a standing turn, so
 * a turn about takes some three steps instead of one swing through the whole
 * turn. And a footprint turns no further from the line to its hip than keeps
 * that line within `ROLL` of the foot's side when the foot lifts, so the
 * ankle's inversion and eversion hold the stance.
 */

/*
 * The furthest a planted leg's line leans to the side of its foot, degrees:
 * 5° inside the ankle's 25° of inversion and eversion (AutoMovieEngineDefaultHumanoidRom),
 * provisional room for the pelvis's drop and list.
 */
export const WALK_HEADING_ROLL: number = 20;

/*
 * The yaw a foot turns in one swing of a standing turn, degrees, at the
 * turn's amplitude, degrees: 73.5 +/- 14.3 at 90, 88.6 +/- 24.4 at 135 and
 * 95.0 +/- 26.0 at 180, over 1.95, 2.75 and 3.25 steps (Khobkhun, Hollands
 * and Richards 2022, Appl Sci 12:5474, Table 1, 20 younger adults turning on
 * level ground at a self-selected speed, inertial sensors); between them
 * linear, and the nearest beyond.
 */
export const WALK_HEADING_STEP: readonly (readonly [number, number])[] = [
  [90, 73.54],
  [135, 88.55],
  [180, 95.0],
];

/*
 * The footfalls an ordinary arrival turns over: the two before the closing
 * pair turn a third and two thirds of the arrival's turn, and the pair faces
 * it.
 */
export const WALK_HEADING_CLOSING: number = 3;

/*
 * A foot's last footprint for `separated`.
 */
export interface IWalkHeadingSeparated {
  /*
   * The ankle, world metres.
   */
  point: IAutoMovieVector3;

  /*
   * Its offset across its facing, metres.
   */
  lateral: number;
}

/*
 * The yaw a foot turns in one swing of a turn of an amplitude.
 * Parameter amplitude: The whole turn, degrees.
 * Returns: Degrees.
 */
export function walkHeadingStep(amplitude: number): number {
  const a: number = Math.abs(amplitude);
  if (a <= WALK_HEADING_STEP[0]![0]) return WALK_HEADING_STEP[0]![1];
  if (a > WALK_HEADING_STEP.at(-1)![0]) return WALK_HEADING_STEP.at(-1)![1];
  const k: number = STEP_AT(a);
  const [x0, y0]: readonly [number, number] = WALK_HEADING_STEP[k]!;
  const [x1, y1]: readonly [number, number] = WALK_HEADING_STEP[k + 1]!;
  return y0 + ((y1 - y0) * (a - x0)) / (x1 - x0);
}

/*
 * The index of the table's span that holds an amplitude, degrees, the earlier
 * one at a shared row.
 */
const STEP_AT: (amplitude: number) => number =
  AutoMovieEngineKeyframeSearch.prepareSegment(
    WALK_HEADING_STEP.length,
    (index: number): number => WALK_HEADING_STEP[index]![0],
    "previous",
  );

/*
 * The footfalls a walk turns its arrival over: `CLOSING`, or, for an arrival
 * turned about further than `CLOSING` step turns carry, as many step turns as
 * it needs, the extra ones taken in place at the arrival, so no footfall
 * turns further from the one before than a step turn and the feet never cross
 * (a step turn, Hase and Stein 1999).
 * Parameter stepTurn: The most one footfall turns from the one before, degrees.
 * Returns: The footfalls, at least `CLOSING`, by the arrival's heading less the
 * way in, degrees.
 */
export function prepareWalkHeadingClosing(
  stepTurn: number,
): (turn: number) => number {
  return (turn: number): number =>
    Math.max(WALK_HEADING_CLOSING, Math.ceil(Math.abs(turn) / stepTurn));
}

/*
 * A heading turned from another toward a target by no more than a bound: a
 * footfall of a walk facing off its entry turns from the entry by at most as
 * many step turns as it is footfalls in.
 * Parameter from: The heading turned from, degrees.
 * Returns: The heading, degrees, by the heading asked, degrees, unwrapped near
 * `from`, and the largest turn, degrees.
 */
export function prepareWalkHeadingCapped(
  from: number,
): (target: number, most: number) => number {
  return (target: number, most: number): number => {
    const turn: number = target - from;
    return from + Math.sign(turn) * Math.min(Math.abs(turn), most);
  };
}

/*
 * How many opening footfalls a walk steps in place to turn about: when a
 * foot's first swing cannot face the way the walk sets off (turning at most
 * `step` of the turn), the feet alternate in place, each turning at most that
 * far, until both face within `twist` of the way, so the walk sets off from
 * feet the pelvis can face between.
 * Parameter twist: How far the pelvis turns from a foot it stands on, degrees
 * (`walkReach.TWIST`).
 * Returns: The count, by the way the walk sets off, degrees, unwrapped about the
 * heading it starts from; the foot that steps first, the feet alternating; each
 * foot's facing before the walk, degrees; the heading the walk starts from,
 * degrees; and whether the walk opens with a step turn (`uncrossed`), whose
 * stance foot stands behind the way's start: its feet turn in place before it
 * sets off however far a swing could turn them, so the pelvis never sets off
 * from a foot behind it. The count is 0 when the first swing of each foot faces
 * the way and the walk is no step turn.
 */
export function prepareWalkHeadingOpening(
  twist: number,
): (
  heading: number,
  lead: AutoMovieHumanSide,
  start: Record<AutoMovieHumanSide, number>,
  yaw: number,
  stepped?: boolean,
) => number {
  return (heading, lead, start, yaw, stepped = false) => {
    const limit: number = walkHeadingStep(heading - yaw);
    let left: number = yaw + AutoMovieEngineMath.wrapDegrees(start.left - yaw);
    let right: number =
      yaw + AutoMovieEngineMath.wrapDegrees(start.right - yaw);
    if (
      !stepped &&
      Math.abs(heading - left) <= limit &&
      Math.abs(heading - right) <= limit
    )
      return 0;
    let side: AutoMovieHumanSide = lead;
    let count: number = 0;
    // A foot already within the twist of the way turns no more in place.
    while (
      Math.abs(heading - left) > twist ||
      Math.abs(heading - right) > twist
    ) {
      const off: number = heading - (side === "left" ? left : right);
      const turn: number = Math.sign(off) * Math.min(limit, Math.abs(off));
      if (side === "left") left += turn;
      else right += turn;
      count++;
      side = side === "left" ? "right" : "left";
    }
    return count;
  };
}

/*
 * The footfalls' facings with each foot turning at most `step` of the walk's
 * largest turn from its own last footprint, in order.
 * Parameter kept: How many footfalls at the end keep their asked facing (the
 * closing pair).
 * Returns: The facings, degrees, by each footfall's facing as the way asks it,
 * degrees, unwrapped about the starting heading; the foot of the first footfall,
 * the feet alternating; each foot's facing before the walk, degrees; and the
 * heading the walk starts from, degrees.
 */
export function prepareWalkHeadingAbout(
  kept: number,
): (
  towards: readonly number[],
  lead: AutoMovieHumanSide,
  start: Record<AutoMovieHumanSide, number>,
  yaw: number,
) => number[] {
  return (towards, lead, start, yaw) => {
    const amplitude: number = Math.max(
      0,
      ...towards.map((toward: number): number => Math.abs(toward - yaw)),
    );
    const limit: number = walkHeadingStep(amplitude);
    const first: number =
      yaw +
      AutoMovieEngineMath.wrapDegrees(
        (lead === "left" ? start.left : start.right) - yaw,
      );
    const second: number =
      yaw +
      AutoMovieEngineMath.wrapDegrees(
        (lead === "left" ? start.right : start.left) - yaw,
      );
    const facings: number[] = [];
    for (let j: number = 0; j < towards.length; ++j) {
      const toward: number = towards[j]!;
      const last: number =
        j === 0 ? first : j === 1 ? second : facings[j - 2]!;
      facings.push(
        j >= towards.length - kept || Math.abs(toward - last) <= limit
          ? toward
          : last + Math.sign(toward - last) * limit,
      );
    }
    return facings;
  };
}

/*
 * The foot that sets off, so its first footprint never lands across the foot
 * it leaves standing: the foot further behind leads, unless its footprint
 * would land past the other foot's line, which on a sharp turn toward the
 * standing foot's side is a crossover through the stance leg; then the other
 * foot leads, the step turn a turn is taken with, the turning foot moving
 * first (Hase and Stein 1999).
 * Parameter lateral: How far either side of the way a first footprint lies,
 * metres.
 * Returns: The lead, by the foot further behind along the way, the lead a
 * straight walk takes; each foot's ankle before the walk, world metres; each
 * foot's facing before the walk, degrees; the way's point under the first
 * footprint, world metres; and the first footprint's facing, degrees.
 */
export function prepareWalkHeadingUncrossed(
  lateral: number,
): (
  behind: AutoMovieHumanSide,
  ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  facings: Record<AutoMovieHumanSide, number>,
  way: IAutoMovieVector3,
  heading: number,
) => AutoMovieHumanSide {
  return (behind, ankles, facings, way, heading) => {
    // A footprint lies `lateral` to its side of the way, along the heading's `+X`.
    const turn: number = (heading * Math.PI) / 180;
    function crosses(side: AutoMovieHumanSide): boolean {
      const left: boolean = side === "left";
      const x: number = (left ? 1 : -1) * lateral;
      const stance: IAutoMovieVector3 = left ? ankles.right : ankles.left;
      const swinging: IAutoMovieVector3 = left ? ankles.left : ankles.right;
      const yaw: number =
        ((left ? facings.right : facings.left) * Math.PI) / 180;
      // The standing foot's right, `+X` turned by its facing's yaw.
      const right: IAutoMovieVector3 = {
        x: -Math.cos(yaw),
        y: 0,
        z: Math.sin(yaw),
      };
      function across(point: IAutoMovieVector3): number {
        return (
          (point.x - stance.x) * right.x + (point.z - stance.z) * right.z
        );
      }
      return (
        across(swinging) *
          across({
            x: way.x + x * Math.cos(turn),
            y: 0,
            z: way.z - x * Math.sin(turn),
          }) <
        0
      );
    }
    const other: AutoMovieHumanSide = behind === "left" ? "right" : "left";
    return crosses(behind) && !crosses(other) ? other : behind;
  };
}

/*
 * A footprint kept on its own side of the other foot's last footprint: a walk
 * that faces away from its way (aside, a sidestep) places each foot its rest
 * separation to its side of the way, and a step longer than the two
 * separations would land the trailing foot past the leading one, a crossover
 * through the stance leg. The footprint then closes up to the other foot
 * instead, the step-close of a sidestep.
 * Parameter side: The footprint's foot.
 * Parameter lateral: The footprint's own offset across the facing, metres.
 * Returns: The footprint, moved across the facing only as far as keeps the
 * two feet their offsets apart, by its ankle, world metres; the other foot's
 * last footprint and its own offset across the facing, or undefined before it
 * has one; and the footprint's facing, degrees.
 */
export function prepareWalkHeadingSeparated(
  side: AutoMovieHumanSide,
  lateral: number,
): (
  point: IAutoMovieVector3,
  other: IWalkHeadingSeparated | undefined,
  toward: number,
) => IAutoMovieVector3 {
  const sign: number = side === "left" ? 1 : -1;
  const own: number = Math.abs(lateral);
  return (point, other, toward) => {
    if (other === undefined) return point;
    const a: number = (toward * Math.PI) / 180;
    // The facing's +X, the body's left.
    const lx: number = Math.cos(a);
    const lz: number = -Math.sin(a);
    const gap: number = own + Math.abs(other.lateral);
    const apart: number =
      sign * ((point.x - other.point.x) * lx + (point.z - other.point.z) * lz);
    if (apart >= gap) return point;
    const shift: number = sign * (gap - apart);
    return { x: point.x + shift * lx, y: point.y, z: point.z + shift * lz };
  };
}

/*
 * A step turn's footprint (Hase and Stein 1999): the turning foot steps round
 * the standing foot's last footprint to its own side of it at the new facing,
 * the two feet their offsets apart across that facing, so a walk turning
 * about before it sets off pivots on the standing foot (an arrival's step
 * turns stay centred on the arrival point instead, `walkStepsFootprints`).
 * Parameter side: The stepping foot.
 * Parameter lateral: The footprint's own offset across the facing, metres.
 * Returns: The footprint's ankle, world metres, by the standing foot's last
 * footprint and its own offset across the facing; the footprint's facing,
 * degrees; and its ankle height, world metres.
 */
export function prepareWalkHeadingAround(
  side: AutoMovieHumanSide,
  lateral: number,
): (
  other: IWalkHeadingSeparated,
  toward: number,
  height: number,
) => IAutoMovieVector3 {
  const sign: number = side === "left" ? 1 : -1;
  const own: number = Math.abs(lateral);
  return (other, toward, height) => {
    const a: number = (toward * Math.PI) / 180;
    // The facing's +X, the body's left.
    const lx: number = Math.cos(a);
    const lz: number = -Math.sin(a);
    const gap: number = own + Math.abs(other.lateral);
    return {
      x: other.point.x + sign * gap * lx,
      y: height,
      z: other.point.z + sign * gap * lz,
    };
  };
}

/*
 * A footprint's heading turned no further from the line to its hip than the
 * ankle can lean sideways when the foot lifts.
 * Parameter leeway: How far across the foot the hip may lie, metres: the leg's
 * height times the tangent of `ROLL`.
 * Returns: The heading, degrees, by the footprint's heading, degrees; its ankle,
 * world metres; the hip over it when the foot lifts, world metres; and whether a
 * hip behind the foot (a backward step) leans the leg the other way.
 */
export function prepareWalkHeadingLeaned(
  leeway: number,
): (
  heading: number,
  point: IAutoMovieVector3,
  hip: IAutoMovieVector3,
  behind: boolean,
) => number {
  return (heading, point, hip, behind) => {
    const reach: number = Math.hypot(hip.x - point.x, hip.z - point.z);
    if (reach <= leeway) return heading;
    const band: number = (Math.asin(leeway / reach) * 180) / Math.PI;
    const line: number = AutoMovieEngineMath.wrapDegrees(
      heading - (Math.atan2(hip.x - point.x, hip.z - point.z) * 180) / Math.PI,
    );
    const off: number =
      behind && Math.abs(line) > 90
        ? AutoMovieEngineMath.wrapDegrees(line - 180)
        : line;
    return heading + Math.max(-band, Math.min(band, off)) - off;
  };
}
