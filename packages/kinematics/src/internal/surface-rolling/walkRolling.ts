import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { lengthOf } from "../least-work/lengthOf";
import type { IRollHeading } from "./IRollHeading";
import type { IRollLook } from "./IRollLook";
import type { IRollView } from "./IRollView";
import type { IWalked } from "./IWalked";
import { ROLL_COORDINATES } from "./ROLL_COORDINATES";
import { lagBehind } from "./lagBehind";

type State = Float64Array;

/**
 * Default maximum radians a whole body turns in one step when no caller budget is supplied.
 * Over a quarter turn, RK2 error is bounded by `turn^2 / 6` radians (and `reach * turn^2 / 6` m).
 */
const TURN: number = 1 / 16;

/** Upper bound on step turn (radians) keeping RK2 quaternion integration stable for coarse budgets. */
const MAX_TURN: number = 0.5;

/**
 * Walk a stretch in which the same relations roll a body. A heading needs the direction
 * at both ends. Without one, sample at the start and two thirds of the way through.
 *
 * What trails follows its lead by {@link lagBehind}. Without a trail it heads along the way,
 * forward or backward, whichever is nearer. While its lead stands it turns on to the next way,
 * and at a begin with `ready` it stands ready for it.
 *
 * @reference [Ralston's second-order rule](https://mooseframework.inl.gov/falcon/source/timeintegrators/Ralston.html)
 * @param props.cuts Seconds at which the movement is not smooth, with both ends, rising.
 * @param props.slow Speed of a lead below which it counts as standing, metres per second.
 */
export function walkRolling({
  rig,
  look,
  cuts,
  begin,
  slow,
  ready,
  mustSplit,
  isEntrySmooth,
  turnBudget,
  smooth,
}: {
  readonly rig: IAutoMovieResolvedRig;
  readonly look: (
    second: number,
    side: AutoMovieCompilerSide,
    state: State,
  ) => IRollLook | string;
  readonly cuts: readonly number[];
  readonly begin: State;
  readonly slow: number;
  readonly ready: boolean;
  readonly mustSplit?: ReadonlySet<number>;
  readonly isEntrySmooth?: (second: number) => boolean;
  readonly turnBudget?: ITurnBudget;
  readonly smooth?: ISmoothTolerance;
}): IWalked | IWalkUndecided | string {
  const { degrees, radians, shortestDegrees } = AutoMovieGeometryMath;
  const steps: readonly IStep[] = cuts
    .slice(1)
    .flatMap((end: number, cut: number): readonly IStep[] => {
      const start: number = cuts[cut]!;
      // Three knots determine the end slopes. Never manufacture a duplicate
      // when the clock has no interior value.
      const mid = start + (end - start) / 2;
      return start < mid && mid < end
        ? [{ from: start, to: mid, ends: false }, { from: mid, to: end, ends: true }]
        : [{ from: start, to: end, ends: true }];
    });
  const wrap = (angle: number): number =>
    radians(shortestDegrees(degrees(angle)));
  /** The least turn after which a direction lies along a way, whichever of both ends goes first. */
  const align = (turn: number): number =>
    turn - Math.PI * Math.round(turn / Math.PI);
  const view = (second: number, { root }: IRollLook): IRollView => ({
    second,
    added: state.slice(ROLL_COORDINATES),
    root,
  });

  let state: State = begin.slice();
  let missing: string | null = null;
  const next: Map<number, INext | null> = new Map();
  /** When and where the lead of a heading goes next, from a step on. */
  const nextWay = (heading: number, from: number): INext | null => {
    const known: INext | null | undefined = next.get(heading);
    if (known === null || (known && known.second > steps[from]!.from))
      return known;
    let found: INext | null = null;
    for (let index: number = from; index < steps.length; ++index) {
      const { to } = steps[index]!;
      const there: IRollLook | string = look(to, "left", state);
      if (typeof there === "string") {
        missing = there;
        break;
      }
      const { speed, way }: IRollHeading = there.headings[heading]!;
      if (speed > slow) {
        found = { second: to, way };
        break;
      }
    }
    next.set(heading, found);
    return found;
  };

  let here: IRollLook | string = look(cuts[0]!, "right", state);
  if (typeof here === "string") return here;
  const set: Map<number, number> = new Map();
  for (let heading: number = 0; heading < here.headings.length; ++heading) {
    const { trail, speed, way, coordinate }: IRollHeading =
      here.headings[heading]!;
    if (trail > 0 || coordinate < 0) continue;
    const wanted: number | undefined =
      speed > slow ? way : ready ? nextWay(heading, 0)?.way : undefined;
    if (wanted === undefined) continue;
    // Past the settling rounds, a turn above the tolerance is read again only while each
    // round halves it. A range that holds the wheel is a miss, not an open search.
    let left: number = Infinity;
    let held: boolean = false;
    for (let round: number = 0; ; ++round) {
      const { angle, change }: IRollHeading = here.headings[heading]!;
      const turn: number = align(wanted - angle);
      const own = here.values;
      if (turn === 0 && here.headings.every(({ coordinate: axis }) => {
        if (axis < 0) return true;
        const value = state[ROLL_COORDINATES + axis]! + own[axis]!;
        const { least, most } = rig.coordinates[axis]!;
        return value >= least && value <= most;
      })) break;
      if (round >= SETTLES) {
        const limit: number = turnBudget?.angle ?? 0;
        if (limit <= 0 || held || Math.abs(turn) <= limit) break;
        if (Math.abs(turn) > left / 2)
          return {
            undecided: `The heading at ${cuts[0]} s does not settle. The turn still to make exceeds its budget (${Math.abs(turn)} > ${limit} rad).`,
            second: cuts[0]!,
            end: cuts[0]!,
            residual: Math.abs(turn),
            limit,
          };
      }
      left = Math.abs(turn);
      state = state.slice();
      change!.forEach((rate: number, index: number): void => {
        state[ROLL_COORDINATES + index]! += rate * turn;
      });
      held = bound(here);
      const again: IRollLook | string = look(cuts[0]!, "right", state);
      if (typeof again === "string") return again;
      here = again;
    }
    set.set(
      coordinate,
      state[ROLL_COORDINATES + coordinate]! -
        begin[ROLL_COORDINATES + coordinate]!,
    );
  }

  const duration: number = cuts.at(-1)! - cuts[0]!;
  let maxReach: number = here.reach;
  const radBudgetFor = (reach: number): number => {
    if (turnBudget === undefined) return 0;
    const extent: number =
      reach > 0
        ? reach
        : turnBudget.characteristicExtent !== undefined && turnBudget.characteristicExtent > 0
          ? turnBudget.characteristicExtent
          : 0;
    return extent > 0
      ? Math.min(turnBudget.angle, turnBudget.distance / extent)
      : turnBudget.angle;
  };
  const turnLimitFor = (currentSpin: number, reach: number): number => {
    if (turnBudget === undefined) return TURN;
    const budget: number = radBudgetFor(reach);
    if (budget <= 0) return 0;
    // A step that turns by `a` errs by `a^3 / 6`. At this limit that is the share of the budget
    // which its time has of the whole walk, times pi / 4. So all steps together stay within the
    // budget, however the turn is spread over the time.
    const wholeTurn: number = Math.max(Math.PI / 2, currentSpin * duration);
    return Math.min(
      MAX_TURN,
      Math.sqrt((3 * budget * (Math.PI / 2)) / wholeTurn),
    );
  };
  const stretches: IRollView[][] = [[view(cuts[0]!, here)]];
  /** How fast the way of each lead turned in the last step. */
  let bends: readonly number[] = here.headings.map((): number => 0);
  // The midpoint departure of a quadratic from its chord is h * |dv| / 8.
  // Reserve half the budget for the later fit. Use the observed rate change
  // to refine the walk even when the root itself never spins.
  const changing = (a: State, b: State, span: number, reach: number): IExcess | null => {
    if (!turnBudget) return null;
    const distance = 4 * turnBudget.distance;
    const angle = 4 * degrees(radBudgetFor(reach));
    for (let i = 0; i < a.length; ++i) {
      if (i >= 3 && i < ROLL_COORDINATES) continue;
      const linear = i < 3 || rig.coordinates[i - ROLL_COORDINATES]!.unit === "m";
      const limit = linear ? distance : angle;
      const residual = Math.abs(a[i]! - b[i]!) * span;
      if (limit > 0 && residual > limit)
        return { residual, limit, unit: linear ? "m" : "deg", quantity: "rate change times the step" };
    }
    return null;
  };
  let stepSize = Infinity;
  for (const [index, { from, to, ends }] of steps.entries())
    for (let second: number = from; second < to; ) {
      const before: IRollLook = here;
      const { headings } = before;
      const turnOver = (
        heading: number,
        there: IRollHeading | null,
        length: number,
      ): readonly [turn: number, bend: number] => {
      const { angle, way, speed, trail }: IRollHeading = headings[heading]!;
      const [goes, went]: readonly [boolean, boolean] = [
        there === null || there.speed > slow,
        speed > slow,
      ];
      const later: number =
          there === null
            ? way + bends[heading]! * length
            : goes
              ? there.way
              : way;
      const bend: number = went ? wrap(later - way) : 0;
      if (trail > 0) {
        const off: number = wrap(angle - (went ? way : later));
        const mean: number =
            there === null ? speed : (speed + there.speed) / 2;
        return [
          lagBehind(off, bend, (mean * length) / trail) - off + bend,
          bend,
        ];
      }
      if (went || (there !== null && goes)) return [align(later - angle), bend];
      const coming: INext | null = nextWay(heading, index);
      return [
          coming === null
            ? 0
            : (align(coming.way - angle) * length) /
              Math.max(length, coming.second - second),
          0,
        ];
    };

      const still: Float64Array = before.move(headings.map((): number => 0));
      const spin: number = 2 * lengthOf(still.subarray(3, 7));
      const initialLimit: number = turnLimitFor(spin, before.reach);
      const rawEnd = Math.min(to, second + stepSize,
        initialLimit > 0 && spin > 0 ? second + initialLimit / spin : to);
      let end: number = rawEnd > second && rawEnd <= to ? rawEnd : to;
      let length: number = end - second;
      let stepSpin: number = spin;
      let precomputedReached: IRollLook | null = null;
      if (headings.length === 0) {
        // The weighted times have first and second moments 1/2 and 1/3.
        // Thus a wheel on a straight cubic rolls the exact distance in each step.
        const first = spinOf(state, still);
        for (;;) {
          const at = second + (2 * length) / 3;
          const inside = second < at && at < end;
          const near = advance(
            state,
            first,
            still,
            inside ? (2 * length) / 3 : length,
          );
          const there = look(inside ? at : end, "left", near);
          if (typeof there === "string") return there;
          if (there.reach > maxReach) maxReach = there.reach;
          const last = there.move([]);
          const later = spinOf(near, last);
          const laterSpin: number = AutoMovieGeometryVector3.length(later);
          stepSpin = Math.max(spin, laterSpin);
          if (turnBudget !== undefined || stepSpin > 0) {
            const limit: number = turnLimitFor(
              stepSpin,
              Math.max(before.reach, there.reach),
            );
            const deltaSpin: number = AutoMovieGeometryVector3.length(
              AutoMovieGeometryVector3.subtract(later, first),
            );
            const half: number = second + length / 2;
            const exceeds = limit > 0 && (turnExcess(stepSpin, deltaSpin, length, limit) ??
              changing(still, last, length / (inside ? 2 / 3 : 1), maxReach));
            if (exceeds) {
              if (half > second && half < end) {
                // With rising speed, take the measured angular step instead
                // of repeating a half-sized trial at every subsequent knot.
                end = stepSpin * length > limit * 1.05
                  ? Math.max(half, second + limit / stepSpin)
                  : half;
                if (end - second >= length) end = half;
                length = end - second;
                continue;
              }
              return unresolved(second, end, exceeds);
            }
          }
          // Adjacent representable seconds admit only the two ends.
          const weight = inside ? 3 / 4 : 1 / 2;
          const nextState: State = advance(
            state,
            AutoMovieGeometryVector3.add(
              AutoMovieGeometryVector3.scale(first, 1 - weight),
              AutoMovieGeometryVector3.scale(later, weight),
            ),
            still.map((rate, slot) => (1 - weight) * rate + weight * last[slot]!),
            length,
          );
          const isCutHere: boolean = ends && end === to;
          const reachedHere: IRollLook | string = look(
            end,
            isCutHere ? "left" : "right",
            nextState,
          );
          if (typeof reachedHere === "string") return reachedHere;
          if (reachedHere.reach > maxReach) maxReach = reachedHere.reach;
          // Check endpoint rates as well so a symmetric velocity peak where v(0) == v(2/3)
          // still refines before slopeRows fits the cubic across the step.
          if (inside && (turnBudget !== undefined || stepSpin > 0)) {
            const endMove: Float64Array = reachedHere.move([]);
            const endSpinVec = spinOf(nextState, endMove);
            const endSpin: number = AutoMovieGeometryVector3.length(endSpinVec);
            if (endSpin > stepSpin) stepSpin = endSpin;
            const limit: number = turnLimitFor(
              stepSpin,
              Math.max(before.reach, there.reach, reachedHere.reach),
            );
            const endDeltaSpin: number = Math.max(
              AutoMovieGeometryVector3.length(
                AutoMovieGeometryVector3.subtract(endSpinVec, first),
              ),
              AutoMovieGeometryVector3.length(
                AutoMovieGeometryVector3.subtract(endSpinVec, later),
              ),
            );
            const half: number = second + length / 2;
            const endExceeds = limit > 0 && (turnExcess(stepSpin, endDeltaSpin, length, limit) ??
              changing(last, endMove, 3 * length, maxReach) ??
              changing(still, endMove, length, maxReach));
            if (endExceeds) {
              if (half > second && half < end) {
                end = stepSpin * length > limit * 1.05
                  ? Math.max(half, second + limit / stepSpin)
                  : half;
                if (end - second >= length) end = half;
                length = end - second;
                continue;
              }
              return unresolved(second, end, endExceeds);
            }
          }
          state = nextState;
          precomputedReached = reachedHere;
          break;
        }
      } else {
        for (;;) {
          const guess: Float64Array = before.move(
            headings.map(
              (_, heading: number): number =>
                turnOver(heading, null, length)[0] / length,
            ),
          );
          const near: State = advance(state, spinOf(state, guess), guess, length);
          const there: IRollLook | string = look(end, "left", near);
          if (typeof there === "string") return there;
          if (there.reach > maxReach) maxReach = there.reach;
          const turned = headings.map((_, heading: number) =>
            turnOver(heading, there.headings[heading]!, length),
          );
          if (missing !== null) return missing;
          const turns: readonly number[] = turned.map(
            ([turn]): number => turn / length,
          );
          const [first, last]: readonly [Float64Array, Float64Array] = [
            before.move(turns),
            there.move(turns),
          ];
          const firstSpin = spinOf(state, first);
          const lastSpin = spinOf(near, last);
          stepSpin = Math.max(
            AutoMovieGeometryVector3.length(firstSpin),
            AutoMovieGeometryVector3.length(lastSpin),
          );
          if (turnBudget !== undefined || stepSpin > 0) {
            const limit: number = turnLimitFor(
              stepSpin,
              Math.max(before.reach, there.reach),
            );
            const deltaSpin: number = AutoMovieGeometryVector3.length(
              AutoMovieGeometryVector3.subtract(lastSpin, firstSpin),
            );
            const half: number = second + length / 2;
            let exceeds = limit > 0 ? turnExcess(stepSpin, deltaSpin, length, limit) ??
              changing(first, last, length, maxReach) : null;
            for (let i = 0; !exceeds && limit > 0 && i < headings.length; ++i) {
              const { trail, speed } = headings[i]!;
              const later = there.headings[i]!.speed;
              if (trail > 0) {
                const travel = Math.max(speed, later) * length;
                if (travel > trail * limit)
                  exceeds = { residual: travel, limit: trail * limit, unit: "m", quantity: "travel behind the lead" };
              } else if (speed > slow && later > slow) {
                const bend = Math.abs(align(turned[i]![1]));
                if (bend > limit)
                  exceeds = { residual: bend, limit, unit: "rad", quantity: "change of heading" };
              }
            }
            if (exceeds) {
              if (half > second && half < end) {
                end = half;
                length = end - second;
                continue;
              }
              return unresolved(second, end, exceeds);
            }
          }
          bends = turned.map(([, bend]): number => bend / length);
          state = advance(
            state,
            AutoMovieGeometryVector3.scale(
              AutoMovieGeometryVector3.add(firstSpin, lastSpin),
              1 / 2,
            ),
            first.map(
              (rate: number, slot: number): number => (rate + last[slot]!) / 2,
            ),
            length,
          );
          bound(there);
          break;
        }
      }
      stepSize = end === to ? Infinity : 2 * length;
      second = end;
      const isCut: boolean = ends && end === to;
      const reached: IRollLook | string =
        precomputedReached ??
        look(
          end,
          isCut ? "left" : "right",
          state,
        );
      if (typeof reached === "string") return reached;
      if (reached.reach > maxReach) maxReach = reached.reach;
      stretches.at(-1)!.push(view(end, reached));
      here = reached;
      if (isCut && index + 1 < steps.length) {
        const behind: IRollLook | string = look(end, "right", state);
        if (typeof behind === "string") return behind;
        if (behind.reach > maxReach) maxReach = behind.reach;
        const isSmooth: boolean =
          mustSplit !== undefined &&
          !mustSplit.has(end) &&
          (isEntrySmooth?.(end) ?? false) &&
          isSmoothAcross(rig, reached, behind, wrap, smooth);
        if (!isSmooth) stretches.push([view(end, behind)]);
        here = behind;
      }
    }
  return { stretches, state, set, reach: maxReach };

  /** Keep a coordinate that steers within its range, and tell whether a range held one. */
  function bound({ headings, values }: IRollLook): boolean {
    let held: boolean = false;
    for (const { coordinate } of headings) {
      if (coordinate < 0) continue;
      const { least, most } = rig.coordinates[coordinate]!;
      const own: number = values[coordinate]!;
      const asked: number = state[ROLL_COORDINATES + coordinate]!;
      const kept: number = Math.min(Math.max(asked, least - own), most - own);
      if (kept !== asked) held = true;
      state[ROLL_COORDINATES + coordinate] = kept;
    }
    return held;
  }
}

/** Preserve the actual quantity and threshold that required subdivision. */
interface IExcess {
  readonly residual: number;
  readonly limit: number;
  readonly unit: "rad" | "deg" | "m";
  readonly quantity: string;
}

function turnExcess(spin: number, change: number, span: number, limit: number): IExcess | null {
  if (spin * span > limit * 1.05)
    return { residual: spin * span, limit: limit * 1.05, unit: "rad", quantity: "turn" };
  if (change * span > limit * 0.5)
    return { residual: change * span, limit: limit * 0.5, unit: "rad", quantity: "spin change times the step" };
  return null;
}

function unresolved(second: number, end: number, { residual, limit, unit, quantity }: IExcess): IWalkUndecided {
  return {
    undecided: `Rolling step [${second}, ${end}] cannot be split at binary64 clock precision. The ${quantity} exceeds its budget (${residual} > ${limit} ${unit}).`,
    second, end, residual, limit,
  };
}

/** Returned when binary64 clock precision prevents meeting the requested rolling step budget. */
interface IWalkUndecided {
  readonly undecided: string;
  readonly second: number;
  readonly end: number;
  readonly residual: number;
  readonly limit: number;
}

/** Readings in which a direction that is set at once settles. A leaning axis turns it by a little more or less than it asks. */
const SETTLES: number = 4;

/** Caller-derived rotation (rad) and rim displacement (m) budget for rolling step sizing. */
interface ITurnBudget {
  /** Maximum composed rotation error, radians. */
  readonly angle: number;

  /** Maximum composed rim/local-extent displacement error, metres. */
  readonly distance: number;

  /**
   * Positive owner characteristic extent (metres) used only when a contact reports zero reach.
   * When omitted and reach is zero, step sizing uses `angle` alone rather than an arbitrary scale.
   */
  readonly characteristicExtent?: number;
}

/** Unit-separated C1 rounding guards across an interior rolling knot. */
interface ISmoothTolerance {
  /** Position and trail rounding guard, metres. */
  readonly distance: number;

  /** Quaternion and heading angle rounding guard, radians. */
  readonly angle: number;

  /** Linear velocity and prismatic coordinate rate rounding guard, metres per second. */
  readonly speed: number;

  /** Quaternion rate rounding guard, radians per second. */
  readonly spin: number;

  /** Revolute coordinate rate rounding guard, degrees per second. */
  readonly coordinateDeg: number;
}

const DEFAULT_SMOOTH: ISmoothTolerance = {
  distance: 1e-9,
  angle: 1e-9,
  speed: 1e-9,
  spin: 1e-9,
  coordinateDeg: 1e-9,
};

const near = (a: number, b: number, absTol: number, relTol: number): boolean =>
  Math.abs(a - b) <= absTol + relTol * Math.max(Math.abs(a), Math.abs(b));

/**
 * Whether rolling root, joint values, headings, and rates stay C1-continuous across an
 * interior knot within floating-point rounding. Any real value, heading, Jacobian, or rate
 * discontinuity returns false so stretches stay split and writeRolled preserves both sides.
 */
function isSmoothAcross(
  rig: IAutoMovieResolvedRig,
  left: IRollLook,
  right: IRollLook,
  wrap: (angle: number) => number,
  tolerance: ISmoothTolerance = DEFAULT_SMOOTH,
): boolean {
  const { position: lp, rotation: lr } = left.root;
  const { position: rp, rotation: rr } = right.root;
  if (
    !near(lp.x, rp.x, tolerance.distance, 1e-12) ||
    !near(lp.y, rp.y, tolerance.distance, 1e-12) ||
    !near(lp.z, rp.z, tolerance.distance, 1e-12)
  )
    return false;
  const reach: number = Math.max(left.reach, right.reach, 1);
  const angleTol: number = Math.min(tolerance.angle, tolerance.distance / reach);
  const spinTol: number = Math.min(tolerance.spin, tolerance.speed / reach);
  const sign: number =
    lr.x * rr.x + lr.y * rr.y + lr.z * rr.z + lr.w * rr.w < 0 ? -1 : 1;
  if (
    !near(lr.x, sign * rr.x, angleTol, 1e-12) ||
    !near(lr.y, sign * rr.y, angleTol, 1e-12) ||
    !near(lr.z, sign * rr.z, angleTol, 1e-12) ||
    !near(lr.w, sign * rr.w, angleTol, 1e-12)
  )
    return false;
  if (left.values.length !== right.values.length) return false;
  for (let i: number = 0; i < left.values.length; ++i) {
    const valTol: number =
      rig.coordinates[i]?.unit === "m"
        ? tolerance.distance
        : Math.min(1e-9, AutoMovieGeometryMath.degrees(angleTol));
    if (!near(left.values[i]!, right.values[i]!, valTol, 1e-12)) return false;
  }
  if (left.headings.length !== right.headings.length) return false;
  for (let i: number = 0; i < left.headings.length; ++i) {
    const a: IRollHeading = left.headings[i]!;
    const b: IRollHeading = right.headings[i]!;
    if (
      a.coordinate !== b.coordinate ||
      !near(a.speed, b.speed, tolerance.speed, 1e-11) ||
      Math.abs(wrap(a.way - b.way)) > angleTol ||
      Math.abs(wrap(a.angle - b.angle)) > angleTol ||
      !near(a.trail, b.trail, tolerance.distance, 1e-12)
    )
      return false;
    if ((a.change === null) !== (b.change === null)) return false;
    if (a.change !== null && b.change !== null) {
      if (a.change.length !== b.change.length) return false;
      for (let j: number = 0; j < a.change.length; ++j)
        if (!near(a.change[j]!, b.change[j]!, 1e-9, 1e-11)) return false;
    }
  }
  const zeros: readonly number[] = left.headings.map((): number => 0);
  const leftRates: Float64Array = left.move(zeros);
  const rightRates: Float64Array = right.move(zeros);
  for (let i: number = 0; i < leftRates.length; ++i) {
    const rateTol: number = i < 3
      ? tolerance.speed
      : i < ROLL_COORDINATES
        ? spinTol
        : rig.coordinates[i - ROLL_COORDINATES]?.unit === "m"
          ? tolerance.speed
          : tolerance.coordinateDeg;
    if (!near(leftRates[i]!, rightRates[i]!, rateTol, 1e-11)) return false;
  }
  return true;
}

function attitudeOf(numbers: Float64Array): IAutoMovieQuaternion {
  const [x, y, z, w] = numbers.subarray(3, 7);
  return { x: x!, y: y!, z: z!, w: w! };
}

/** The angular velocity of the root that belongs to the rates of a state, radians per second. */
function spinOf(state: State, rates: Float64Array): IAutoMovieVector3 {
  const { inverse, multiply } = AutoMovieGeometryQuaternion;
  const { x, y, z } = multiply(attitudeOf(rates), inverse(attitudeOf(state)));
  return AutoMovieGeometryVector3.scale({ x, y, z }, 2);
}

/** Go on from a state for a time. The attitude turns about one axis, and all else goes straight. */
function advance(
  state: State,
  spin: IAutoMovieVector3,
  rates: Float64Array,
  length: number,
): State {
  const { fromAxisAngleVector, multiply, normalize } =
    AutoMovieGeometryQuaternion;
  const next: State = state.map(
    (value: number, slot: number): number => value + length * rates[slot]!,
  );
  const { x, y, z, w } = normalize(
    multiply(
      fromAxisAngleVector(AutoMovieGeometryVector3.scale(spin, length)),
      attitudeOf(state),
    ),
  );
  next.set([x, y, z, w], 3);
  return next;
}

/** One step of a walk. */
interface IStep {
  readonly from: number;
  readonly to: number;

  /** Whether the movement has a knot at its end. */
  readonly ends: boolean;
}

/** The next way of a lead that stands. */
interface INext {
  readonly second: number;
  readonly way: number;
}
