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
  return samples.flatMap((a, index) =>
    samples.slice(index + 1).flatMap((b) => {
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      if (dx === 0 && dy === 0) return [];
      return [
        { weights: [-dy, dx], value: dx * a.y - dy * a.x },
        { weights: [dx, dy], value: dx * a.x + dy * a.y },
        { weights: [dx, dy], value: dx * b.x + dy * b.y },
      ];
    }),
  );
}
