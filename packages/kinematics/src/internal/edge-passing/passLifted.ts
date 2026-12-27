import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
} from "@automovie/interface";

import type { ILiftedKnot } from "./ILiftedKnot";

/**
 * Lead what a lift adds to the joints through all of its solved seconds between two heights.
 *
 * A difference that rests at each solved second gives between two of them less than a leg on hinges
 * needs, so the frame sinks there again. Its rate is the one of the parabola through the
 * second and both neighbours. At both heights it is at most three times the slope toward the
 * contact and never against it: a cubic that leaves its other end with rate zero and passes this
 * bound begins backward, because its second derivative there is `6 slope - 2 rate` over its time.
 *
 * @param knots All solved seconds of the lifts in rising order, each with the pose of the movement below it.
 * @param between The time from one height to the other.
 * @param start The second at which the difference grows out of nothing.
 * @param end The second at which it is nothing again.
 * @param opened What the lifts move. A root goes straight and keeps its rate. */
export function passLifted(
  knots: readonly ILiftedKnot[],
  between: IAutoMovieMotionInterval,
  { start, end }: IAutoMovieMotionInterval,
  opened: readonly IAutoMovieResolvedPart.IUnknown[],
): readonly ILiftedKnot[] {
  const first: number = knots.findIndex(
    ({ knot }) => knot.second === between.start,
  );
  const last: number = knots.findIndex(
    ({ knot }) => knot.second === between.end,
  );
  if (first === -1 || last - first < 2) return knots;
  const rated: ILiftedKnot[] = knots.slice();
  for (const { body, coordinates } of opened) {
    if (coordinates.length === 0) continue;
    const poses = knots.map(({ knot, below }) => ({
      second: knot.second,
      lifted: bodyIn(knot.pose, body),
      below: bodyIn(below, body),
    }));
    const added = (
      index: number,
      coordinate: number,
    ): readonly [second: number, value: number] => {
      const pose = poses[index];
      if (pose === undefined) return [index < 0 ? start : end, 0];
      return [
        pose.second,
        (pose.lifted?.values[coordinate] ?? 0) - (pose.below?.values[coordinate] ?? 0),
      ];
    };
    const slope = (
      index: number,
      coordinate: number,
    ): readonly [value: number, lasts: number] => {
      const [[from, one], [to, other]] = [
        added(index, coordinate),
        added(index + 1, coordinate),
      ];
      return to > from ? [(other - one) / (to - from), to - from] : [0, 0];
    };
    for (let index: number = first; index <= last; ++index) {
      const { lifted, below } = poses[index]!;
      if (lifted === undefined || below === undefined || below.rates === null)
        continue;
      const rates: Float64Array = below.rates.slice();
      for (const coordinate of coordinates) {
        if (index > first && index < last) {
          const [[before, near], [behind, far]] = [
            slope(index - 1, coordinate),
            slope(index, coordinate),
          ];
          rates[coordinate]! += (far * before + near * behind) / (near + far);
          continue;
        }
        const inward: 1 | -1 = index === first ? 1 : -1;
        const [[one, near], [other, far], [outer]] = inward === 1
          ? [
              slope(index, coordinate),
              slope(index + 1, coordinate),
              slope(index - 1, coordinate),
            ]
          : [
              slope(index - 1, coordinate),
              slope(index - 2, coordinate),
              slope(index, coordinate),
            ];
        const rate: number = ((2 * near +
          far) * one -
          near * other) /
          (near +
          far);
        if (rate * outer > 0)
          rates[coordinate]! +=
            Math.sign(rate) * Math.min(Math.abs(rate), 3 * Math.abs(outer));
      }
      const { knot, below: under } = rated[index]!;
      rated[index] = {
        knot: { ...knot, pose: { bodies: knot.pose.bodies.map((one) => (one.body === body ? { ...one, rates } : one)) } },
        below: under,
      };
    }
  }
  return rated;
}

const bodyIn = (
  { bodies }: IAutoMovieResolvedPose,
  body: number,
): IAutoMovieResolvedPose.IBody | undefined =>
  bodies.find((one) => one.body === body);
