import type { IAutoMovieRigJointBall } from "@automovie/interface";

import type { ILeadBorder } from "./ILeadBorder";

/**
 * Every line at which another plane can begin to bound a twist: the lines through two measured
 * swings, and the lines square to them at both.
 *
 * The first ones hold the edges of every triangle. The others part the sides from the corners
 * for what lies outside of all samples.
 */
export function twistBorders(
  samples: readonly IAutoMovieRigJointBall.ITwist[],
): readonly ILeadBorder[] {
  const borders: Map<string, ILeadBorder> = new Map();
  // Samples on a grid name most of these lines many times, so each is written with 1 as its first weight.
  const add = (x: number, y: number, value: number): void => {
    const scale: number = x === 0 ? y : x;
    const border: ILeadBorder = {
      weights: [x === 0 ? 0 : 1, y / scale],
      value: value / scale,
    };
    borders.set(
      `${border.weights[0]} ${border.weights[1]} ${border.value}`,
      border,
    );
  };
  for (const [index, a] of samples.entries())
    for (let second = index + 1; second < samples.length; ++second) {
      const b = samples[second]!;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      if (dx === 0 && dy === 0) continue;
      add(-dy, dx, dx * a.y - dy * a.x);
      add(dx, dy, dx * a.x + dy * a.y);
      add(dx, dy, dx * b.x + dy * b.y);
    }
  return [...borders.values()];
}
