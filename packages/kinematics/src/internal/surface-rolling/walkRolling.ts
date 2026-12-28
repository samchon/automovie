import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMotionSampling,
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
 * Radians that a whole body turns at most in one step. The rate at which a box tips over its edge
 * changes with its angle, and the mean of both ends then misses a quarter turn by `TURN² / 6`,
 * which is a sixth of a millimetre on a box of half a metre.
 */
const TURN: number = 1 / 16;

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
  readonly smooth?: ISmoothTolerance;
}): IWalked | string {
  const { degrees, radians, shortestDegrees } = AutoMovieGeometryMath;
  const steps: readonly IStep[] = cuts
    .slice(1)
    .flatMap((end: number, cut: number): readonly IStep[] => {
      const start: number = cuts[cut]!;
      const count: number = Math.max(
        2,
        // Root spin alone does not bound the acceleration of a driven joint.
        Math.ceil((end - start) / AutoMovieGeometryMotionSampling.FRAME_STEP),
      );
      const at = (index: number): number =>
        index === count ? end : start + ((end - start) * index) / count;
      return Array.from({ length: count }, (_, index: number): IStep => ({
        from: at(index),
        to: at(index + 1),
        ends: index === count - 1,
      }));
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
    for (let round: number = 0; round < SETTLES; ++round) {
      const { angle, change }: IRollHeading = here.headings[heading]!;
      const turn: number = align(wanted - angle);
      const own = here.values;
      if (turn === 0 && here.headings.every(({ coordinate: axis }) => {
        if (axis < 0) return true;
        const value = state[ROLL_COORDINATES + axis]! + own[axis]!;
        const { least, most } = rig.coordinates[axis]!;
        return value >= least && value <= most;
      })) break;
      state = state.slice();
      change!.forEach((rate: number, index: number): void => {
        state[ROLL_COORDINATES + index]! += rate * turn;
      });
      bound(here);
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

  const stretches: IRollView[][] = [[view(cuts[0]!, here)]];
  /** How fast the way of each lead turned in the last step. */
  let bends: readonly number[] = here.headings.map((): number => 0);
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
      const parts: number = Math.max(
        1,
        Math.ceil(((to - second) * spin) / TURN),
      );
      const rawEnd: number = parts === 1 ? to : second + (to - second) / parts;
      const end: number = rawEnd > second && rawEnd <= to ? rawEnd : to;
      const length: number = end - second;
      if (headings.length === 0) {
        // The weighted times have first and second moments 1/2 and 1/3.
        // Thus a wheel on a straight cubic rolls the exact distance in each step.
        const at = second + (2 * length) / 3;
        const inside = second < at && at < end;
        const first = spinOf(state, still);
        const near = advance(
          state,
          first,
          still,
          inside ? (2 * length) / 3 : length,
        );
        const there = look(inside ? at : end, "left", near);
        if (typeof there === "string") return there;
        const last = there.move([]);
        const later = spinOf(near, last);
        // Adjacent representable seconds admit only the two ends.
        const weight = inside ? 3 / 4 : 1 / 2;
        state = advance(
          state,
          AutoMovieGeometryVector3.add(
            AutoMovieGeometryVector3.scale(first, 1 - weight),
            AutoMovieGeometryVector3.scale(later, weight),
          ),
          still.map((rate, slot) => (1 - weight) * rate + weight * last[slot]!),
          length,
        );
      } else {
        const guess: Float64Array = before.move(
          headings.map(
            (_, heading: number): number =>
              turnOver(heading, null, length)[0] / length,
          ),
        );
        const near: State = advance(state, spinOf(state, guess), guess, length);
        const there: IRollLook | string = look(end, "left", near);
        if (typeof there === "string") return there;
        const turned = headings.map((_, heading: number) =>
          turnOver(heading, there.headings[heading]!, length),
        );
        if (missing !== null) return missing;
        const turns: readonly number[] = turned.map(
          ([turn]): number => turn / length,
        );
        bends = turned.map(([, bend]): number => bend / length);
        const [first, last]: readonly [Float64Array, Float64Array] = [
          before.move(turns),
          there.move(turns),
        ];
        state = advance(
          state,
          AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.add(
              spinOf(state, first),
              spinOf(near, last),
            ),
            1 / 2,
          ),
          first.map(
            (rate: number, slot: number): number => (rate + last[slot]!) / 2,
          ),
          length,
        );
        bound(there);
      }

      second = end;
      const isCut: boolean = ends && end === to;
      const reached: IRollLook | string = look(
        end,
        isCut ? "left" : "right",
        state,
      );
      if (typeof reached === "string") return reached;
      stretches.at(-1)!.push(view(end, reached));
      here = reached;
      if (isCut && index + 1 < steps.length) {
        const behind: IRollLook | string = look(end, "right", state);
        if (typeof behind === "string") return behind;
        const isSmooth: boolean =
          mustSplit !== undefined &&
          !mustSplit.has(end) &&
          (isEntrySmooth?.(end) ?? false) &&
          isSmoothAcross(reached, behind, smooth);
        if (!isSmooth) stretches.push([view(end, behind)]);
        here = behind;
      }
    }
  return { stretches, state, set, reach: here.reach };

  /** Keep a coordinate that steers within its range. */
  function bound({ headings, values }: IRollLook): void {
    for (const { coordinate } of headings) {
      if (coordinate < 0) continue;
      const { least, most } = rig.coordinates[coordinate]!;
      const own: number = values[coordinate]!;
      state[ROLL_COORDINATES + coordinate] = Math.min(
        Math.max(state[ROLL_COORDINATES + coordinate]!, least - own),
        most - own,
      );
    }
  }
}

/** Readings after which a direction that is set at once has settled. A leaning axis turns it by a little more or less than it asks. */
const SETTLES: number = 4;

/** Unit-separated continuity tolerances across an interior rolling knot. */
interface ISmoothTolerance {
  /** Position and trail jump limit, metres. */
  readonly distance: number;

  /** Quaternion and heading angle jump limit, radians. */
  readonly angle: number;

  /** Linear velocity jump limit, metres per second. */
  readonly speed: number;

  /** Quaternion rate jump limit, radians per second. */
  readonly spin: number;

  /** Driven coordinate rate jump limit, coordinate units per second. */
  readonly coordinate: number;
}

const DEFAULT_SMOOTH: ISmoothTolerance = {
  distance: 1e-9,
  angle: 1e-9,
  speed: 1e-9,
  spin: 1e-9,
  coordinate: 1e-9,
};

/** Whether rolling root, headings, and rates stay C1-continuous across an interior knot. */
function isSmoothAcross(
  left: IRollLook,
  right: IRollLook,
  tolerance: ISmoothTolerance = DEFAULT_SMOOTH,
): boolean {
  const { position: lp, rotation: lr } = left.root;
  const { position: rp, rotation: rr } = right.root;
  if (
    Math.abs(lp.x - rp.x) > tolerance.distance ||
    Math.abs(lp.y - rp.y) > tolerance.distance ||
    Math.abs(lp.z - rp.z) > tolerance.distance
  )
    return false;
  const sign: number =
    lr.x * rr.x + lr.y * rr.y + lr.z * rr.z + lr.w * rr.w < 0 ? -1 : 1;
  if (
    Math.abs(lr.x - sign * rr.x) > tolerance.angle ||
    Math.abs(lr.y - sign * rr.y) > tolerance.angle ||
    Math.abs(lr.z - sign * rr.z) > tolerance.angle ||
    Math.abs(lr.w - sign * rr.w) > tolerance.angle
  )
    return false;
  if (left.headings.length !== right.headings.length) return false;
  for (let i: number = 0; i < left.headings.length; ++i) {
    const a: IRollHeading = left.headings[i]!;
    const b: IRollHeading = right.headings[i]!;
    if (
      Math.abs(a.speed - b.speed) > tolerance.speed ||
      Math.abs(a.way - b.way) > tolerance.angle ||
      Math.abs(a.angle - b.angle) > tolerance.angle ||
      Math.abs(a.trail - b.trail) > tolerance.distance
    )
      return false;
  }
  const zeros: readonly number[] = left.headings.map((): number => 0);
  const leftRates: Float64Array = left.move(zeros);
  const rightRates: Float64Array = right.move(zeros);
  for (let i: number = 0; i < leftRates.length; ++i) {
    const rateTol: number = i < 3
      ? tolerance.speed
      : i < ROLL_COORDINATES
        ? tolerance.spin
        : tolerance.coordinate;
    if (Math.abs(leftRates[i]! - rightRates[i]!) > rateTol) return false;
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
