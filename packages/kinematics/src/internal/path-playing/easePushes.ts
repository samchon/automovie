import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Bounds } from "./Bounds";
import { EASES } from "./EASES";
import type { IPushJump } from "./IPushJump";
import type { IPushStretch } from "./IPushStretch";
import { reachOfRate } from "./reachOfRate";
import { roundOfRate } from "./roundOfRate";

/** Share of the greatest speed of a way below which it rests. */
const RESTING: number = 1e-9;

/** Share of the seconds to the next change, or to an end, over which one is taken. */
const SHARE: number = 1 / 4;

/** Greatest size of an ease of a value and of its derivatives over its share. */
const VALUE: Bounds = [1, 1.5, 6, 12, 0];

/** The same for a corner that is rounded. */
const ROUND: Bounds = [1, 2, 2, 0, 0];

/** The same for a rate that is taken at an end of the way. */
const END: Bounds = [4 / 27, 1, 4, 6, 0];

/**
 * Take the jumps out of a push and out of its rate, so that the frame which follows it neither
 * turns at once nor changes at once how fast it turns.
 *
 * A way through stated points is a cubic between each two of them, whose third derivative jumps at
 * every point. The push holds the second one, so its rate jumps there, and a frame that follows it
 * exactly has two turning speeds at one second.
 *
 * Half of a change is taken before its second and half behind it. A way that begins or ends at rest
 * goes over there from the plain weight of a frame that stands, or to it, and since the way has no
 * seconds outside, the whole of that change is taken inside. A change of the rate moves the
 * direction only beside its second, and by no more than the tolerance.
 *
 * @param fall Acceleration of free fall.
 * @param tolerance A change of the direction below this many degrees is none, and neither is one of
 *   its rate below as many degrees per second.
 *
 * @reference [mav_comm](https://github.com/ethz-asl/mav_comm): `EigenMavStateFromEigenTrajectoryPoint`, the turning speed of a frame borne along its thrust, from the third derivative of its way.
 */
export function easePushes(
  stretches: readonly IPushStretch[],
  fall: number,
  tolerance: number,
): IEasedPushes {
  const stand: IPush = { value: [0, fall, 0], rate: [0, 0, 0] };
  const fastest: number = Math.max(0, ...stretches.map((one) => one.fastest));
  const changes: IChange[] = [];
  const jumps: IPushJump[] = [];
  const meet = (
    second: number,
    before: IPush,
    after: IPush,
    ahead: number,
  ): void => {
    const angle: number = between(before.value, after.value);
    const spin: number = turnsApart(before, after);
    if (angle <= tolerance && spin <= tolerance) return;
    changes.push({
      second,
      value: apart(before.value, after.value),
      rate: apart(before.rate, after.rate),
      spin,
      ahead,
    });
    if (angle <= tolerance) return;
    const middle: readonly number[] = before.value.map(
      (one, axis) => one + ahead * (after.value[axis]! - one),
    );
    jumps.push({
      second,
      off: Math.max(
        ahead > 0 ? between(before.value, middle) : 0,
        ahead < 1 ? between(middle, after.value) : 0,
      ),
    });
  };
  stretches.forEach((stretch, index) => {
    const before: IPushStretch | undefined = stretches[index - 1];
    const own: IPush = stretch.read(stretch.from);
    if (before) meet(stretch.from, before.read(before.to), own, 1 / 2);
    else if (stretch.speeds[0] <= RESTING * fastest)
      meet(stretch.from, stand, own, 0);
  });
  const last: IPushStretch | undefined = stretches.at(-1);
  if (last && last.speeds[1] <= RESTING * fastest)
    meet(last.to, last.read(last.to), stand, 1);
  if (changes.length === 0) return { stretches, jumps };

  const [first, end]: readonly [number, number] = [
    stretches[0]!.from,
    last!.to,
  ];
  const groups: readonly (readonly IEase[])[] = changes.map((
    { second, value, rate, spin, ahead },
    index,
  ) => {
    const early: number = SHARE * (second - (changes[index - 1]?.second ?? first));
    const late: number = SHARE * ((changes[index + 1]?.second ?? end) - second);
    const round: ReturnType<typeof roundOfRate> = roundOfRate(spin, tolerance, early, late);
    // An end of the way has no seconds on its other side, so it keeps its value there.
    const reach: number = reachOfRate(spin, tolerance, early + late);
    const times = (all: readonly number[], factor: number): readonly number[] => all.map((
      one,
    ) => factor * one);
    return [
      { from: second - early, to: second, amount: times(value, ahead), shape: EASES.rises, sizes: VALUE },
      { from: second, to: second + late, amount: times(value, ahead - 1), shape: EASES.falls, sizes: VALUE },
      ...(ahead === 1
        ? [{ from: second - reach, to: second, amount: times(rate, reach), shape: EASES.arrives, sizes: END }]
        : ahead === 0
          ? [{ from: second, to: second + reach, amount: times(rate, -reach), shape: EASES.departs, sizes: END }]
          : [
            { from: second - round.early, to: second, amount: times(rate, round.height), shape: EASES.bends, sizes: ROUND },
            { from: second, to: second + round.late, amount: times(rate, round.height), shape: EASES.straightens, sizes: ROUND },
          ]),
    ].filter(({ from, to, amount }) => to > from && amount.some((one) => one !== 0));
  });
  // Each change uses at most a quarter of the distance to either
  // neighbour. Only the value and rate within one group can overlap.
  let group: number = 0;
  return {
    stretches: stretches.flatMap((stretch) => {
      const { from, to } = stretch;
      while (group < groups.length && groups[group]!.every((one) => one.to <= from)) ++group;
      const eases: IEase[] = [];
      for (let i = group; i < groups.length; ++i) {
        const own = groups[i]!;
        if (own.length && own.every((one) => one.from >= to)) break;
        for (const one of own)
          if (one.from < to && one.to > from) eases.push(one);
      }
      const cuts: readonly number[] = Array.from(new Set([
        from, ...eases.flatMap(({ from, to }) => [from, to]).filter((
          one,
        ) => one > from && one < to), to,
      ])).sort((a, b) => a - b);
      return cuts.slice(1).map((to, index): IPushStretch => {
        const part: IPushStretch = { ...stretch, from: cuts[index]!, to };
        return eases.filter((one) => one.from < to && one.to > part.from).reduce(add, part);
      });
    }),
    jumps,
  };
}

/** Pushes that go over into each other, with the jumps that they had. */
interface IEasedPushes {
  readonly stretches: readonly IPushStretch[];
  readonly jumps: readonly IPushJump[];
}

/** A push with its rate. */
type IPush = ReturnType<IPushStretch["read"]>;

/** One change of the push, and how much of it is taken before its second. */
interface IChange {
  readonly second: number;
  readonly value: readonly number[];
  readonly rate: readonly number[];

  /** Degrees per second between both turns of the direction. */
  readonly spin: number;
  readonly ahead: number;
}

/** What is added to the push between two seconds. */
interface IEase {
  readonly from: number;
  readonly to: number;
  readonly amount: readonly number[];

  /** Polynomial of the share of these seconds. */
  readonly shape: (typeof EASES)[keyof typeof EASES];

  /** Greatest size of the cubic and of its derivatives. */
  readonly sizes: Bounds;
}

function apart(
  one: readonly number[],
  other: readonly number[],
): readonly number[] {
  return other.map((value, axis) => value - one[axis]!);
}

function vectorOf([x, y, z]: readonly number[]): IAutoMovieVector3 {
  return { x: x!, y: y!, z: z! };
}

/** Degrees between two pushes. One that is 0 has no direction, so nothing turns. */
function between(a: readonly number[], b: readonly number[]): number {
  const V = AutoMovieGeometryVector3;
  const [one, other]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    vectorOf(a),
    vectorOf(b),
  ];
  return AutoMovieGeometryMath.degrees(
    AutoMovieGeometryMath.atan2(
      V.length(V.cross(one, other)),
      V.dot(one, other),
    ),
  );
}

/** Degrees per second between the turns of two pushes. One that is 0 has no direction to turn. */
function turnsApart(before: IPush, after: IPush): number {
  const V = AutoMovieGeometryVector3;
  const [one, other]: readonly IAutoMovieVector3[] = [before, after].map(
    ({ value, rate }): IAutoMovieVector3 => {
      const push: IAutoMovieVector3 = vectorOf(value);
      const square: number = V.dot(push, push);
      return square === 0
        ? push
        : V.scale(V.cross(push, vectorOf(rate)), 1 / square);
    },
  );
  return AutoMovieGeometryMath.degrees(V.length(V.subtract(other!, one!)));
}

/** A push with a part of a change added. */
function add(
  stretch: IPushStretch,
  { from, to, amount, shape: [c0, c1, c2, c3], sizes: [s0, s1, s2, s3] }: IEase,
): IPushStretch {
  const seconds: number = to - from;
  const size: number = Math.sqrt(
    amount.reduce((sum, one) => sum + one * one, 0),
  );
  return {
    ...stretch,
    read: (second) => {
      const { value, rate } = stretch.read(second);
      const u: number = Math.max(0, Math.min(1, (second - from) / seconds));
      const share: number = c0 + u * (c1 + u * (c2 + u * c3));
      const change: number = (c1 + u * (2 * c2 + 3 * u * c3)) / seconds;
      return {
        value: value.map((one, axis) => one + share * amount[axis]!),
        rate: rate.map((one, axis) => one + change * amount[axis]!),
      };
    },
    bound: (first, last) => {
      const [w0, w1, w2, w3, w4]: Bounds = stretch.bound(first, last);
      return [
        w0 + s0 * size,
        w1 + (s1 * size) / seconds,
        w2 + (s2 * size) / (seconds * seconds),
        w3 + (s3 * size) / (seconds * seconds * seconds),
        w4,
      ];
    },
  };
}
