import type { IAutoMovieStagedLoose } from "@automovie/interface";

import type { IStillMeasure } from "./IStillMeasure";

/**
 * How fast the points of one loose part move as a whole, metres per second, in the
 * axes in which they are stored.
 *
 * It is the root mean square over the points. Between two steps the velocity of a
 * point is a parabola in the hull of three control values, and a mean square is
 * convex, so the greatest of the three bounds the step. That value stands for every
 * second of the step.
 *
 * @param blocks The stored blocks of one part. Seconds without a block count as rest.
 */
export function looseMeasure(
  blocks: readonly Pick<IAutoMovieStagedLoose, "interval" | "step" | "points" | "places" | "speeds">[],
): IStillMeasure {
  const steps: readonly Float64Array[] = blocks.map(boundSteps);
  function bound(start: number, end: number): number {
    let most: number = 0;
    for (const [i, { interval, step }] of blocks.entries()) {
      if (interval.start > end || interval.end < start) continue;
      const known: Float64Array = steps[i]!;
      const last: number = known.length - 1;
      const first: number = Math.min(
        last,
        Math.max(0, Math.floor((start - interval.start) / step)),
      );
      const final: number = Math.min(
        last,
        Math.max(first, Math.ceil((end - interval.start) / step) - 1),
      );
      for (let at: number = first; at <= final; ++at)
        most = Math.max(most, known[at]!);
    }
    return most;
  }
  return {
    bound,
    speed: (second): number => bound(second, second),
    change: (start, end): number => {
      const middle: number = start + (end - start) / 2;
      return bound(start, end) - bound(middle, middle);
    },
  };
}

/** The bound of each step of a block. A block of one step has the speed that it states. */
function boundSteps(
  { step, points, places, speeds }: Pick<IAutoMovieStagedLoose, "step" | "points" | "places" | "speeds">,
): Float64Array {
  const width: number = 3 * points;
  const pieces: number = Math.max(1, places.length / width - 1);
  const bounds: Float64Array = new Float64Array(pieces);
  for (let piece: number = 0; piece < pieces; ++piece) {
    const [from, to]: readonly [number, number] = [
      piece * width,
      Math.min(piece + 1, places.length / width - 1) * width,
    ];
    let [leaves, between, comes]: [number, number, number] = [0, 0, 0];
    for (let i: number = 0; i < width; ++i) {
      const [first, last]: readonly [number, number] = [
        speeds[from + i]!,
        speeds[to + i]!,
      ];
      const middle: number = from === to
        ? first
        : 3 * (places[to + i]! - places[from + i]!) / step - first - last;
      leaves += first * first;
      between += middle * middle;
      comes += last * last;
    }
    bounds[piece] = Math.sqrt(Math.max(leaves, between, comes) / points);
  }
  return bounds;
}
