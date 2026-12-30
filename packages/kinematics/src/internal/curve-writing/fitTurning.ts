import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "../mass-leading/IMassState";
import { isOneSecond } from "./isOneSecond";
import { joinInstants } from "./joinInstants";

/** Halvings of one piece after which no curve is found. */
const HALVINGS: number = 16;

/** Pieces without a curve that is near enough, after which every other one is taken as it is. */
const UNMET: number = 16;

/**
 * Shares of a piece at which its curve is compared. The outer two are thirds of its halves, so a
 * split reads them no more.
 */
const LOOKS: readonly number[] = [1 / 6, 1 / 2, 5 / 6];

/**
 * The greatest error of a cubic through four equal steps over that at the outer looks.
 *
 * The error goes as `s (s - 1/3) (s - 2/3) (1 - s)`, which is at most 1/81 and 5/432 at 1/6.
 */
const GREATEST: number = 16 / 15;

/** Rounding of a sum over the links of a body. */
const ROUNDING: number = 64 * Number.EPSILON;

/**
 * Write the angular momentum of some bodies about their common centre over time.
 *
 * Its rate is what enters a balance, and nobody knows that rate at one second. So each piece
 * is the cubic through four equal steps, whose rate errs by at most 18 times its own error
 * over the length of the piece. It is halved until this error would shift the load on the
 * contacts by less than the tolerance. Where no halving brings it there, the nearest curve counts
 * and is told once.
 *
 * @param bends Seconds at which the movement may bend, rising, with its begin and end.
 * @param readAt Reads the mass. At a second at which it bends both sides are asked.
 * @param fall Size of the free fall, metres per second squared.
 * @param tolerance Greatest shift of the load, metres.
 * @param tell Takes a finding without a place.
 * @param shortest Seconds below which a stalled derivative fit stops early.
 */
export function fitTurning(
  bends: readonly number[],
  readAt: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<IMassState>,
  fall: number,
  tolerance: number,
  tell: IPasses["tell"],
  shortest: number = 0,
): IAutoMovieStagingResult<IAutoMovieStagedCurve> {
  const { seconds, read } = joinInstants(bends, readAt);
  const times: number[] = [seconds[0]!];
  const coefficients: number[] = [];
  let unmet: number = 0;

  const lay = (
    start: number,
    end: number,
    a: IMassState,
    d: IMassState,
    depth: number,
    parentRawMiss: number,
    stallStreak: number,
    thirds: readonly [Sample, Sample] | null,
  ): IAutoMovieStagingResult<null> => {
    const length: number = end - start;
    // Four equal steps within one instant are lost in the rounding of their seconds.
    const linear: boolean = isOneSecond(start, end);
    const readInside = (
      sampleTime: number,
    ): IAutoMovieStagingResult<IMassState> => {
      if (sampleTime <= start) return { success: true, value: a };
      if (sampleTime >= end) return { success: true, value: d };
      return read(sampleTime, "right");
    };
    const lookTimes: number[] = LOOKS.map((share) => start + share * length);
    const looks: IMassState[] = [];
    for (let look: number = 0; look < lookTimes.length; ++look) {
      const one: IAutoMovieStagingResult<IMassState> = readInside(
        lookTimes[look]!,
      );
      if (!one.success) return one;
      looks.push(one.value);
    }
    let piece: number[];
    const states: IMassState[] = [a, d, ...looks];
    let inner: readonly [Sample, Sample] | null = null;
    if (linear) {
      piece = (["x", "y", "z"] as const).flatMap((axis) => [
        a.turning[axis],
        (d.turning[axis] - a.turning[axis]) / length,
        0,
        0,
      ]);
    } else {
      if (thirds) inner = thirds;
      else {
        const first = start + (1 / 3) * length;
        const second = start + (2 / 3) * length;
        const b: IAutoMovieStagingResult<IMassState> = readInside(first);
        if (!b.success) return b;
        const c: IAutoMovieStagingResult<IMassState> = readInside(second);
        if (!c.success) return c;
        inner = [[first, b.value], [second, c.value]];
      }
      const [[first, b], [second, c]] = inner;
      states.push(b, c);
      piece = (["x", "y", "z"] as const).flatMap((axis) =>
        throughFour(
          a.turning[axis],
          b.turning[axis],
          c.turning[axis],
          d.turning[axis],
          first - start,
          second - start,
          length,
        ),
      );
    }
    // Translating the centre does not change the moment about it. Only
    // without weight do we need the change of velocity as a force scale.
    const pull: number = fall > 0
      ? fall
      : AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(d.velocity, a.velocity)) / length;
    const scale: number = ROUNDING * Math.max(...states.map((one) =>
      AutoMovieGeometryVector3.length(one.turning)));
    let worst: number = 0;
    let worstRaw: number = 0;
    // Six complete turns can agree at every sixth. Check a non-uniform
    // instant before accepting an original interval, and again if a split
    // still looks constant. The thirds used by either child stay unchanged.
    for (let look: number = 0; look <= LOOKS.length; ++look) {
      if (look === LOOKS.length) {
        if (linear || worst > 1) break;
        if (depth > 0 && states.some(({ turning }) =>
          AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.subtract(turning, a.turning)) >
            Math.max(scale, a.mass * pull * tolerance * length / (18 * GREATEST)))) break;
        const at: number = start + (Math.SQRT2 - 1) * length;
        const extra = readInside(at);
        if (!extra.success) return extra;
        lookTimes.push(at);
        looks.push(extra.value);
      }
      const { turning, mass } = looks[look]!;
      const sampleTime: number = lookTimes[look]!;
      const u: number =
        sampleTime <= start
          ? 0
          : sampleTime >= end
            ? length
            : sampleTime - start;
      const at = (axis: number): number =>
        piece[4 *
          axis]! +
          u * (piece[4 * axis +
          1]! +
          u * (piece[4 * axis +
          2]! +
          u * piece[4 * axis +
          3]!));
      const missed: IAutoMovieVector3 = {
        x: at(0) - turning.x,
        y: at(1) - turning.y,
        z: at(2) - turning.z,
      };
      const missLen: number = AutoMovieGeometryVector3.length(missed);
      if (missLen <= scale) continue;
      if (missLen > worstRaw) worstRaw = missLen;
      const limit: number = mass * pull * tolerance;
      const ratio: number = limit > 0
        ? (18 * GREATEST * missLen) / (length * limit)
        : Infinity;
      if (ratio > worst) worst = ratio;
    }
    const isMet: boolean = worst <= 1;
    // Compare length-independent raw turning miss so halving `length` never inflates the stall test.
    const nextStreak: number =
      depth > 0 && worstRaw >= STALL * parentRawMiss ? stallStreak + 1 : 0;
    const middle: number = start + length / 2;
    const canHalve: boolean = middle > start && middle < end;
    // Halving a smooth quartic reduces the raw error sixteenfold and the
    // torque error eightfold, even below the stated clock tolerance. A
    // reduction of at most twofold no longer improves the derivative bound.
    const stalled: boolean =
      (depth >= STALL_DEPTH && nextStreak >= STALL_STREAK) ||
      (length <= shortest && depth > 0 &&
        (worstRaw >= STALL * parentRawMiss ||
          (depth >= SHORTEST_HALVINGS && 2 * worstRaw >= parentRawMiss)));
    if (isMet || !canHalve || depth === HALVINGS || unmet === UNMET || stalled) {
      if (!isMet && unmet < UNMET && ++unmet === 1)
        tell(
          stagingFinding({
            kind: "undecided",
            segments: [],
            value: middle,
            expected: "A turning of the bodies without a jump",
            reason: `The angular momentum of the bodies could not be followed near ${middle} s. The nearest curve counts.`,
            fix: "Give the movement of the joints there more time.",
          }),
        );
      times.push(end);
      coefficients.push(...piece);
      return { success: true, value: null };
    }
    // The movement bends at the given seconds alone, so both halves meet in one state.
    const [before, half, after] = looks as [IMassState, IMassState, IMassState];
    const first: IAutoMovieStagingResult<null> = lay(
      start,
      middle,
      a,
      half,
      depth + 1,
      worstRaw,
      nextStreak,
      inner && [[lookTimes[0]!, before], inner[0]],
    );
    return first.success
      ? lay(
          middle,
          end,
          half,
          d,
          depth + 1,
          worstRaw,
          nextStreak,
          inner && [inner[1], [lookTimes[2]!, after]],
        )
      : first;
  };

  for (let index: number = 1; index < seconds.length; ++index) {
    const [start, end]: readonly [number, number] = [
      seconds[index - 1]!,
      seconds[index]!,
    ];
    if (end <= start) continue;
    const first: IAutoMovieStagingResult<IMassState> = read(start, "right");
    if (!first.success) return first;
    const last: IAutoMovieStagingResult<IMassState> = read(end, "left");
    if (!last.success) return last;
    const laid: IAutoMovieStagingResult<null> = lay(
      start,
      end,
      first.value,
      last.value,
      0,
      Infinity,
      0,
      null,
    );
    if (!laid.success) return laid;
  }
  return {
    success: true,
    value: {
      kind: "place",
      width: 3,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    },
  };
}

/** Share of parent raw turning miss above which a split counts as non-improving. */
const STALL: number = 0.85;

/** Consecutive non-improving halvings required before declaring a jump discontinuity stall. */
const STALL_STREAK: number = 5;

/** Minimum halving depth before a jump stall may stop refinement, protecting localized smooth turns. */
const STALL_DEPTH: number = 8;

/** Halvings before comparing derivative error on a short span. */
const SHORTEST_HALVINGS: number = 4;

/** Child pieces inherit the actual sample clock along with the momentum. */
type Sample = readonly [second: number, state: IMassState];

/** Interpolate the four readings in seconds from the start, lowest power first. */
function throughFour(
  a: number,
  b: number,
  c: number,
  d: number,
  first: number,
  second: number,
  length: number,
): readonly number[] {
  // The two rounded thirds are not evenly spaced on a short interval
  // far from zero. Divided differences preserve constant torque there.
  const ab = (b - a) / first;
  const bc = (c - b) / (second - first);
  const cd = (d - c) / (length - second);
  const abc = (bc - ab) / second;
  const bcd = (cd - bc) / (length - first);
  const cubic = (bcd - abc) / length;
  return [
    a,
    ab - first * (abc - second * cubic),
    abc - (first + second) * cubic,
    cubic,
  ];
}
