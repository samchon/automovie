import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import type { IPlaceState } from "../least-work/IPlaceState";
import { movementIndex } from "../least-work/movementIndex";
import { standingFrame } from "../least-work/standingFrame";
import type { IRelationSide } from "../mass-movement/IRelationSide";
import type { RateBound } from "../mass-movement/RateBound";
import { listContactSpans } from "../mass-movement/listContactSpans";
import { prepareRollingBend } from "../mass-movement/prepareRollingBend";
import { readSpanRates } from "../mass-movement/readSpanRates";
import { takeRelationSide } from "../mass-movement/takeRelationSide";
import { isStill } from "../staged-motion/isStill";
import type { IRoller } from "./IRoller";
import type { IRollingPair } from "./IRollingPair";
import type { ISlipBound } from "./ISlipBound";
import { placeRound } from "./placeRound";
import { prepareLevelPair } from "./prepareLevelPair";
import { reachOf } from "./reachOf";
import { touchRound } from "./touchRound";

/**
 * Bound how far a round side slips over the other one since the begin of a time, at every second of
 * it.
 *
 * The speed of the slip is read at both ends and the middle of a part and added up by Simpson's
 * rule. The bound of its third rate over the part bounds what the rule misses, and how far the slip
 * goes inside of the part. A part is halved where that is too coarse.
 *
 * A touch that jumps, as from one edge of a cube to the next, has no such rate. There the parts are
 * halved until the greatest speed of both sides over the part moves neither of them noticeably.
 * Both ends of a wheel that stay equally low do not jump. {@link prepareLevelPair} shows this and
 * lets their mean stand for them.
 *
 * Both directions of the plane count together in the axes of the lower side. A single one counts
 * where its axis is fixed in them.
 *
 * @reference [M. Abramowitz and I. A. Stegun, Handbook of Mathematical Functions (NBS, 1964), §25.4.5]: Simpson's rule. Its Peano kernel for a bounded third derivative gives `h^4 / 576`.
 * @param props.pieces The movement as it is played.
 * @param props.allowed The slip that is asked for, metres. It sets how finely is read.
 * @returns Nothing where the slip has no bound: over a curved surface other than a ball under a
 *   ball, for a frame without rates, and where the touch jumps too often. A barrel that rolls and
 *   turns at once, or a wheel whose axle leans while it turns, jumps from end to end in this way.
 */
export function boundSlip({
  staging,
  pieces,
  roller: { pair, held, tolerance },
  pieceIndex,
  interval,
  allowed,
}: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly roller: Pick<IRoller, "pair" | "held" | "tolerance">;
  readonly pieceIndex?: ReturnType<typeof movementIndex>;
  readonly interval: IAutoMovieMotionInterval;
  readonly allowed: number;
}): ISlipBound | null {
  const both: boolean = held[0] && held[1];
  // The axes of a first side that rolls turn with it.
  if (!both && (pair.touch !== null || (pair.first && pair.surface.rolls !== null)))
    return null;
  const under = takeRelationSide(staging, pair.flat);
  const over = takeRelationSide(staging, pair.round);
  if (!under.success || !over.success) return null;
  const indexMovement = pieceIndex?.pieces === pieces ? pieceIndex : movementIndex({ pieces });
  const sides: readonly [IRelationSide, IRelationSide] = [under.value, over.value];
  const spans = sides.map((side) =>
    isFixed(side) ? null : listContactSpans(staging, pieces, interval, side));
  const ratesOver = (side: IRelationSide, part: IAutoMovieMotionInterval): RateBound => {
    const all = spans[side === sides[0] ? 0 : 1];
    return all ? readSpanRates(all, part) : STILL;
  };
  const prepare = (seen: IRollingPair) => prepareRollingBend(
    { staging, pieces },
    interval,
    seen,
    sides,
    ratesOver,
    tolerance.time,
  );
  const level = spans[0] === null
    ? prepareLevelPair(staging, pieces, pair, interval.start, indexMovement)
    : [];
  const readers = new Map<IRollingPair, ReturnType<typeof prepareRollingBend>>();
  let bendOver: ReturnType<typeof prepareRollingBend>;
  const reach: number = reachOf(pair);
  const whole: number = interval.end - interval.start;
  const knots: readonly number[] = [
    ...new Set([
      interval.start,
      interval.end,
      ...spans.flatMap((all) => all?.map(({ stretch }) => stretch.end) ?? []),
    ]),
  ].sort((a, b) => a - b);

  let sum: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, 0, 0);
  let error: number = 0;
  let most: number = 0;
  let fastest: number = interval.start;
  let grown: number = 0;
  let jumps: number = 0;
  for (const [index, end] of knots.slice(1).entries()) {
    const start: number = knots[index]!;
    const second: number = start + (end - start) / 2;
    // An interval with no representable midpoint can still carry finite travel.
    if (second <= start || second >= end) return null;
    const seen = level.find((one) => one.holds({ start, end }))?.pair ?? pair;
    bendOver = readers.get(seen) ?? prepare(seen);
    readers.set(seen, bendOver);
    const from: ISample | null = read(start, "right");
    const middle: ISample | null = read(second, "right");
    const to: ISample | null = read(end, "left");
    jumps = JUMPS;
    if (!from || !middle || !to || !settle(from, middle, to)) return null;
  }
  return Number.isFinite(most) ? { most, fastest } : null;

  function isFixed({ body, link, frame }: IRelationSide): boolean {
    if (body < 0) return true;
    if (link !== 0) return false;
    // A fixed start still permits a statement to move the root or its joints.
    const own = indexMovement.byBody.get(body)?.find((one) =>
      one.interval.start < interval.end && one.interval.end > interval.start);
    if (!own) return standingFrame(staging, frame) !== null;
    return own.interval.start <= interval.start && own.interval.end >= interval.end &&
      own.holder < 0 && !own.parted?.length && !!own.place && !!own.attitude &&
      !own.place.terminal && !own.attitude.terminal &&
      !own.place.repeats && !own.attitude.repeats &&
      isStill(own.place.coefficients, own.place.width) &&
      isStill(own.attitude.coefficients, own.attitude.width);
  }

  /** Read how fast the round side passes the other one, in the axes of that one. */
  function read(second: number, side: AutoMovieCompilerSide): ISample | null {
    const seen: IPlaceState | string = placeRound(staging, pieces, pair, second, side, indexMovement);
    if (typeof seen === "string") return null;
    const { arm, up, passes } = touchRound(pair, seen);
    const { linear, angular } = seen.velocity;
    const passed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      linear,
      AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.scale(angular, AutoMovieGeometryMath.radians(1)), arm),
    );
    return {
      second,
      at: seen.at,
      slip: both
        ? AutoMovieGeometryVector3.addScaled(passed, up, -AutoMovieGeometryVector3.dot(passed, up))
        : AutoMovieGeometryVector3.create(passes[held[0] ? 0 : 1], 0, 0),
    };
  }

  /** Add the slip of a part to that before it, or say that it has no bound. */
  function settle(from: ISample, middle: ISample, to: ISample): boolean {
    const span: number = to.second - from.second;
    const part: IAutoMovieMotionInterval = { start: from.second, end: to.second };
    const left: number = from.second + (middle.second - from.second) / 2;
    const right: number = middle.second + (to.second - middle.second) / 2;
    const divides: boolean = left > from.second && left < middle.second &&
      right > middle.second && right < to.second;
    const halve = (): boolean => {
      const first: ISample | null = read(left, "right");
      const last: ISample | null = read(right, "right");
      return first !== null && last !== null &&
        settle(from, first, middle) && settle(middle, last, to);
    };

    const bend: number | null = bendOver(part, from.at);
    if (bend === null || bend === Infinity) {
      // Only two balls have a bound over a curved surface, and no shorter part gives another one.
      if (bend === null && pair.touch !== null) return false;
      const way: number = span * speedOver(part, from.at);
      if (way > allowed * JUMP) {
        jumps -= 1;
        return divides && jumps >= 0 && halve();
      }
      error += way;
      most = Math.max(most, AutoMovieGeometryVector3.length(sum) + error);
      return true;
    }

    // The clock can round the midpoint towards either end. Evaluate the
    // interpolating quadratic at the true half and include its remainder
    // M h³ |u - 1/2| / 24 in both the integral and the speed bound.
    const u = (middle.second - from.second) / span;
    if (!(u > 0 && u < 1)) return false;
    const { addScaled, scale } = AutoMovieGeometryVector3;
    const mid = u === 0.5 ? middle.slip : addScaled(
      addScaled(scale(middle.slip, 0.25 / (u * (1 - u))), from.slip, (u - 0.5) / (2 * u)),
      to.slip, (0.5 - u) / (2 * (1 - u)),
    );
    const offset = bend * span * span * span * Math.abs(u - 0.5) / 24;
    const added: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.add(addScaled(from.slip, mid, 4), to.slip),
      span / 6,
    );
    const next: IAutoMovieVector3 = AutoMovieGeometryVector3.add(sum, added);
    const missed: number = (bend * span * span * span * span) / 576 + 2 * span * offset / 3;
    // The quadratic through three evenly spaced readings is at most 5/4 of the greatest of them.
    const speed: number =
      1.25 * Math.max(AutoMovieGeometryVector3.length(from.slip), AutoMovieGeometryVector3.length(mid) + offset, AutoMovieGeometryVector3.length(to.slip)) +
      (bend * span * span * span) / BEND;
    // Each second is at most half of the part away from one of its ends.
    const inside: number = (speed * span) / 2;
    const ends: number = Math.max(AutoMovieGeometryVector3.length(sum), AutoMovieGeometryVector3.length(next)) + error + missed;
    if (
      divides &&
      (missed > (allowed * MISSED * span) / whole ||
        (ends <= allowed && ends + inside > allowed && inside > allowed * INSIDE))
    )
      return halve();
    sum = next;
    error += missed;
    most = Math.max(most, ends + inside);
    if (AutoMovieGeometryVector3.length(added) > grown) {
      grown = AutoMovieGeometryVector3.length(added);
      fastest = middle.second;
    }
    return true;
  }

  /** Bound how fast any point of the round side passes the other side near the touch. */
  function speedOver(part: IAutoMovieMotionInterval, at: IAutoMovieRigidTransform): number {
    const [below, above]: readonly RateBound[] = sides.map((side) => ratesOver(side, part));
    if (!below || !above || below === "shorter" || above === "shorter") return Infinity;
    const moved: number = below.place[1]! + above.place[1]!;
    const far: number = AutoMovieGeometryVector3.length(at.position) + (part.end - part.start) * moved + reach;
    return moved + reach * above.turn[1]! + far * below.turn[1]!;
  }
}

/** The rates of a side that never moves. */
const STILL: IFrameRates = {
  place: new Float64Array(5),
  turn: Float64Array.of(1, 0, 0, 0, 0),
};

/**
 * Share of `M h^3` by which a function with a third rate up to `M` can leave the quadratic through
 * its values at both ends and the middle of `h`, as the divisor `72 sqrt 3`.
 */
const BEND: number = 72 * Math.sqrt(3);

/** Share of the allowed slip that the rule may miss over the whole time. */
const MISSED: number = 1 / 8;

/** Share of it below which the slip inside of a part is not divided further. */
const INSIDE: number = 1 / 64;

/** Share of it that a part with a jump of the touch may add. */
const JUMP: number = 1 / 256;

/**
 * Halvings around jumps of the touch between two knots. One jump takes about twenty on each side of
 * it, and a few more where the bound of the turn is coarse.
 */
const JUMPS: number = 256;

/** The slip at a second. */
interface ISample {
  readonly second: number;

  /** The round side seen from the lower one. */
  readonly at: IAutoMovieRigidTransform;

  /** Metres per second. */
  readonly slip: IAutoMovieVector3;
}
