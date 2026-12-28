import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { Bounds } from "./Bounds";
import type { IPushJump } from "./IPushJump";
import type { IPushStretch } from "./IPushStretch";
import { MOST_PIECES } from "./MOST_PIECES";
import { chainBounds } from "./chainBounds";
import { easePushes } from "./easePushes";
import { leastLength } from "./leastLength";
import { listPushes } from "./listPushes";
import { multiplyBounds } from "./multiplyBounds";

/** Share of all seconds below which a part is no longer halved. */
const SHORTEST: number = 1e-12;

/** Share of the greatest push below which what is left of one is rounding. */
const NO_PUSH: number = 1e-9;

const COMPONENTS: readonly number[] = [0, 1, 2, 3];

/**
 * Write the least turn from up to where the support of a frame pushes, over a progress.
 *
 * A support pushes along the acceleration `w` of the frame less gravity. The least turn from up `Y`
 * to it is the quaternion `(Y × w, |w| + w · Y)` at unit length, so the frame turns about level
 * axes alone and keeps what its own attitude says about the direction in which it looks. No
 * integral and no search is in it: it follows from the way and its timing in closed form.
 *
 * Each part of the seconds becomes one cubic with exact values and rates at its ends. Its error is
 * at most `h⁴ / 384` times the fourth derivative of the turn, which follows from the greatest sizes
 * of the push by the rules for products and for functions of functions. A part that misses the
 * tolerance is halved.
 *
 * Where nothing pushes, as in free fall, or the push goes straight down within the tolerance, no turn
 * is the least one. There the frame goes over from the last known turn to the next one, on the
 * nearer side.
 *
 * @param fall Acceleration of free fall.
 * @param tolerance Greatest error, as the sine of half of its angle.
 * @returns The turns, or the number of pieces when that is more than {@link MOST_PIECES}.
 */
export function balanceWay(
  way: IAutoMovieStagedCurve,
  progress: IAutoMovieStagedCurve,
  fall: number,
  tolerance: number,
): IBalancedWay | number {
  const [first, last]: readonly [number, number] = [
    progress.times[0]!,
    progress.times.at(-1)!,
  ];
  // One half is for what the eased push strays by, and the other for the cubics that follow it.
  const half: number = tolerance / 2;
  const pushes: readonly IPushStretch[] = listPushes(way, progress, fall);
  const { stretches, jumps } = easePushes(
    pushes,
    fall,
    2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(half, 1)),
  );
  const none: number = NO_PUSH *
    Math.max(fall, ...stretches.map((
    { from, to, bound },
  ) => bound(from, to)[0]));
  const parts: IPart[] = [];
  let error: number = 0;
  let loose: number | null = null;
  for (const stretch of stretches) {
    const open: (readonly [
      from: number,
      to: number,
      begin: IReadPush,
      end: IReadPush,
    ])[] = [
      [stretch.from, stretch.to, stretch.read(stretch.from), stretch.read(stretch.to)],
    ];
    for (let part = open.pop(); part !== undefined; part = open.pop()) {
      const [from, to, begin, end] = part;
      const missed: number | null = miss(stretch, from, to, begin.value, end.value);
      const middle: number = (from + to) / 2;
      if (
        missed === null ||
        (missed > half &&
          (to - from <= SHORTEST * (last -
          first) ||
          middle <= from ||
          middle >= to))
      ) {
        loose ??= from;
        parts.push({ to, ends: null });
      } else if (missed <= half) {
        error = Math.max(error, missed);
        parts.push({ to, ends: [turnOf(begin), turnOf(end)] });
      } else {
        const mid: IReadPush = stretch.read(middle);
        open.push([middle, to, mid, end], [from, middle, begin, mid]);
      }
      if (parts.length > MOST_PIECES) return parts.length;
    }
  }
  return {
    curve: write(),
    error: stretches === pushes ? error : error + half,
    jumps,
    loose,
  };

  /**
   * Greatest error of one cubic, infinite where no bound shows one, or `null` where nothing pushes up at
   * all: neither anything at all nor, within the tolerance of its direction, anything but straight down.
   */
  function miss(
    stretch: IPushStretch,
    from: number,
    to: number,
    begin: readonly number[],
    end: readonly number[],
  ): number | null {
    const sizes: Bounds = stretch.bound(from, to);
    const stray: number = ((to - from) * (to - from) / 8) * sizes[2];
    const least: number = leastLength(begin, end, stray);
    // Next to straight down the least turn goes around with every small change, and its bound grows
    // with the inverse square of what is left of it. So the turn ends where nobody can tell the two.
    const down: number = 2 * half * half * least;
    if (Math.max(lift(begin), lift(end)) + 2 * stray <= Math.max(none, down))
      return null;
    if (least <= 0) return Infinity;
    const size: Bounds = chainBounds(
      [
        sizes[0],
        1 / (2 * least),
        1 / (4 * AutoMovieGeometryMath.pow(least, 3)),
        3 / (8 * AutoMovieGeometryMath.pow(least, 5)),
        15 / (16 * AutoMovieGeometryMath.pow(least, 7)),
      ],
      multiplyBounds(sizes, sizes),
    );
    // The three numbers of the push and its size, which stands beside one of them.
    const plain = sizes.map(
      (one, order) => one + size[order]!,
    ) as readonly number[] as Bounds;
    const share: number = AutoMovieGeometryMath.pow(to - from, 4) / 384;
    const downward: number = -Math.max(begin[1]!, end[1]!) - stray;
    if (downward < 0) {
      const upward: number = least + Math.min(begin[1]!, end[1]!) - stray;
      return upward <= 0
        ? Infinity
        : share * multiplyBounds(plain, inverseSize(plain, 2 * least * upward))[4];
    }
    // Below the level the part upward is a small difference. The same turn follows there from the
    // direction of the level part `u` and from what the push goes down: `(Y 횞 u (|w| - w 쨌 Y) / |u|, |u|)`.
    const level: number = leastLength(levelOf(begin), levelOf(end), stray);
    if (level <= 0) return Infinity;
    const beside: Bounds = [
      Math.max(...[begin, end].map((one) => leastLength(levelOf(one), levelOf(one), 0))) + stray,
      sizes[1],
      sizes[2],
      sizes[3],
      sizes[4],
    ];
    const facing: Bounds = multiplyBounds(
      beside,
      inverseSize(beside, level * level),
    );
    const [turn, rest]: readonly [Bounds, Bounds] = [
      multiplyBounds(facing, plain),
      multiplyBounds(beside, facing),
    ];
    return share * multiplyBounds(
      turn.map((one, order) => one + rest[order]!) as readonly number[] as Bounds,
      inverseSize(plain, 2 * least * (least + downward)),
    )[4];
  }

  /** The curve of all parts, with those that show no turn between their neighbours. */
  function write(): IAutoMovieStagedCurve {
    const times: number[] = [first];
    const coefficients: number[] = [];
    let side: number = 1;
    let before: readonly number[] | null = null;
    for (let index: number = 0; index < parts.length; ++index) {
      const { ends } = parts[index]!;
      if (ends) {
        const [begin, end]: readonly [ITurn, ITurn] = ends;
        const turned = (one: readonly number[]): readonly number[] => one.map(
          (value) => side * value,
        );
        append(
          parts[index]!.to,
          turned(begin.value),
          turned(begin.rate),
          turned(end.value),
          turned(end.rate),
        );
        before = turned(end.value);
        continue;
      }
      while (index + 1 < parts.length && parts[index +
        1]!.ends === null)
        ++index;
      const next: readonly number[] | null = parts[index +
        1]?.ends?.[0].value ??
        null;
      const from: readonly number[] = before ?? next ?? [0, 0, 0, 1];
      if (next && before)
        side =
          before.reduce((sum, one, c) => sum + one * next[c]!, 0) < 0 ? -1 : 1;
      const to: readonly number[] = next ? next.map((one) => side * one) : from;
      const still: readonly number[] = [0, 0, 0, 0];
      append(parts[index]!.to, from, still, to, still);
      before = to;
    }
    return {
      kind: "attitude",
      width: 4,
      times: Float64Array.from(times),
      coefficients: Float64Array.from(coefficients),
    };

    function append(
      to: number,
      begin: readonly number[],
      leaving: readonly number[],
      end: readonly number[],
      coming: readonly number[],
    ): void {
      const out: Float64Array = new Float64Array(16);
      for (const c of COMPONENTS)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(out, 4 * c, to - times.at(-1)!, begin[c]!, leaving[c]!, end[c]!, coming[c]!);
      coefficients.push(...out);
      times.push(to);
    }
  }
}

/** The turns that keep a frame on its support. */
interface IBalancedWay {
  /** Attitude over the seconds since the begin, for the left of the frame's own one. */
  readonly curve: IAutoMovieStagedCurve;

  /** Greatest distance to a unit quaternion of the exact turn. */
  readonly error: number;

  readonly jumps: readonly IPushJump[];

  /** The first second at which nothing pushes, or only straight down, or `null`. */
  readonly loose: number | null;
}

/** The turn at one second. */
interface ITurn {
  readonly value: readonly number[];
  readonly rate: readonly number[];
}

/** One cubic, whose turn is `null` where the push shows none. */
interface IPart {
  readonly to: number;
  readonly ends: readonly [ITurn, ITurn] | null;
}

/**
 * Bounds of one through the length of a vector.
 *
 * @param vector Bounds of the vector.
 * @param square Least square of its length, above 0.
 */
function inverseSize(vector: Bounds, square: number): Bounds {
  const root: number = 1 / Math.sqrt(square);
  return chainBounds(
    [
      root,
      root / (2 * square),
      (3 * root) / (4 * (square * square)),
      (15 * root) / (8 * AutoMovieGeometryMath.pow(square, 3)),
      (105 * root) / (16 * AutoMovieGeometryMath.pow(square, 4)),
    ],
    multiplyBounds(vector, vector),
  );
}

/** The part of a push that goes neither up nor down. */
function levelOf([x, , z]: readonly number[]): readonly number[] {
  return [x!, z!];
}

/** The size of a push and its part upward together, without the loss of digits where it goes down. */
function lift([x, y, z]: readonly number[]): number {
  const level: number = x! * x! + z! * z!;
  const size: number = Math.sqrt(level + y! * y!);
  if (y! >= 0) return size + y!;
  return level / (size - y!);
}

/** One read push state at a second. */
type IReadPush = ReturnType<IPushStretch["read"]>;

/** The least turn from up to a push that is not 0 and does not go straight down. */
function turnOf({ value, rate }: IReadPush): ITurn {
  const [x, y, z]: readonly number[] = value;
  const [dx, dy, dz]: readonly number[] = rate;
  const size: number = Math.sqrt(x! * x! + y! * y! + z! * z!);
  const plain: readonly number[] = [z!, 0, -x!, lift(value)];
  const plainRate: readonly number[] = [
    dz!,
    0,
    -dx!,
    (x! * dx! + y! * dy! + z! * dz!) / size + dy!,
  ];
  const square: number = plain.reduce((sum, one) => sum + one * one, 0);
  const root: number = 1 / Math.sqrt(square);
  const growth: number = plain.reduce((sum, one, c) => sum + one * plainRate[c]!, 0) /
    square;
  return {
    value: plain.map((one) => root * one),
    rate: plain.map((one, c) => root * (plainRate[c]! - growth * one)),
  };
}
