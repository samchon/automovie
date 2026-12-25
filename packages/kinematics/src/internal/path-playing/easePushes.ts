import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Bounds } from "./Bounds";
import type { IPushJump } from "./IPushJump";
import type { IPushStretch } from "./IPushStretch";

/** Share of the greatest speed of a way below which it rests. */
const RESTING: number = 1e-9;

/** Share of the seconds to the next jump, or to an end, over which a jump is taken. */
const SHARE: number = 1 / 4;

/**
 * Take the jumps out of a push, so that the frame which follows it never turns at once.
 *
 * Half of a jump is taken before its second and half behind it. A way that begins or ends at rest
 * jumps there from the plain weight of a frame that stands, or to it, and since the way has no
 * seconds outside, the whole of that jump is taken inside. Each runs in and out with a rate of 0,
 * as `3 u² - 2 u³` of its share `u`.
 *
 * @param fall Acceleration of free fall.
 * @param tolerance A change of the direction below this many degrees is none.
 */
export function easePushes(
  stretches: readonly IPushStretch[],
  fall: number,
  tolerance: number,
): IEasedPushes {
  const stand: readonly number[] = [0, fall, 0];
  const fastest: number = Math.max(0, ...stretches.map((one) => one.fastest));
  const changes: IChange[] = [];
  const jumps: IPushJump[] = [];
  const meet = (
    second: number,
    before: readonly number[],
    after: readonly number[],
    ahead: number,
  ): void => {
    const angle: number = between(before, after);
    if (angle <= tolerance) return;
    const middle: readonly number[] = before.map(
      (one, axis) => one + ahead * (after[axis]! - one),
    );
    changes.push({
      second,
      value: after.map((one, axis) => one - before[axis]!),
      ahead,
    });
    jumps.push({
      second,
      off: Math.max(
        ahead > 0 ? between(before, middle) : 0,
        ahead < 1 ? between(middle, after) : 0,
      ),
    });
  };
  stretches.forEach((stretch, index) => {
    const before: IPushStretch | undefined = stretches[index - 1];
    const own: readonly number[] = stretch.read(stretch.from).value;
    if (before) meet(stretch.from, before.read(before.to).value, own, 1 / 2);
    else if (stretch.speeds[0] <= RESTING * fastest)
      meet(stretch.from, stand, own, 0);
  });
  const last: IPushStretch | undefined = stretches.at(-1);
  if (last && last.speeds[1] <= RESTING * fastest)
    meet(last.to, last.read(last.to).value, stand, 1);
  if (changes.length === 0) return { stretches, jumps };

  const [first, end]: readonly [number, number] = [
    stretches[0]!.from,
    last!.to,
  ];
  const eases: readonly IEase[] = changes.flatMap((
    { second, value, ahead },
    index,
  ) => {
    const early: number = SHARE * (second - (changes[index - 1]?.second ?? first));
    const late: number = SHARE * ((changes[index + 1]?.second ?? end) - second);
    return [
      { from: second - early, to: second, amount: value.map((one) => ahead * one), rises: true },
      { from: second, to: second + late, amount: value.map((one) => (ahead - 1) * one), rises: false },
    ].filter(({ from, to }) => to > from);
  });
  return {
    stretches: stretches.flatMap((stretch) => {
      const cuts: readonly number[] = Array.from(new Set([
        stretch.from, ...eases.flatMap(({ from, to }) => [from, to]).filter((
          one,
        ) => one > stretch.from && one < stretch.to), stretch.to,
      ])).sort((a, b) => a - b);
      return cuts.slice(1).map((to, index): IPushStretch => {
        const part: IPushStretch = { ...stretch, from: cuts[index]!, to };
        const ease: IEase | undefined = eases.find((one) => one.from < to && one.to > part.from);
        return ease ? add(part, ease) : part;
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

/** One change of the push, and how much of it is taken before its second. */
interface IChange {
  readonly second: number;
  readonly value: readonly number[];
  readonly ahead: number;
}

/** What is added to the push between two seconds, from `amount` to 0 or from 0 to it. */
interface IEase {
  readonly from: number;
  readonly to: number;
  readonly amount: readonly number[];
  readonly rises: boolean;
}

/** Degrees between two pushes. One that is 0 has no direction, so nothing turns. */
function between(a: readonly number[], b: readonly number[]): number {
  const V = AutoMovieGeometryVector3;
  const [one, other]: readonly IAutoMovieVector3[] = [a, b].map(
    ([x, y, z]) => ({ x: x!, y: y!, z: z! }),
  );
  return AutoMovieGeometryMath.degrees(
    AutoMovieGeometryMath.atan2(
      V.length(V.cross(one!, other!)),
      V.dot(one!, other!),
    ),
  );
}

/** A push with a part of a jump added. */
function add(
  stretch: IPushStretch,
  { from, to, amount, rises }: IEase,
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
      const grown: number = u * u * (3 - 2 * u);
      const [share, change]: readonly [number, number] = [rises ? grown : 1 - grown, ((rises ? 6 : -6) * u * (1 - u)) / seconds];
      return { value: value.map((one, axis) => one + share * amount[axis]!), rate: rate.map((
        one,
        axis,
      ) => one + change * amount[axis]!) };
    },
    bound: (first, last) => {
      const [w0, w1, w2, w3, w4]: Bounds = stretch.bound(first, last);
      // The share changes by at most 3/2, 6 and 12 in its first three derivatives.
      return [w0 + size, w1 + (1.5 * size) / seconds, w2 + (6 * size) / seconds ** 2, w3 + (12 * size) / (seconds * seconds * seconds), w4];
    },
  };
}
