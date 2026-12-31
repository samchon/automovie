import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieRigJointBall,
} from "@automovie/interface";

import { shoulderBorder } from "./shoulderBorder";

/**
 * Reuse a shoulder sweep while its axis, reference direction and follower
 * curve agree. The ball's free ranges and the joint placement are applied
 * separately, even on a hit.
 */
export function installShoulderBorder(
  registry: IAutoMovieCompilerRegistry,
): (current: IAutoMovieCompilerQueryContext) => typeof shoulderBorder {
  const border = registry.register<
    Parameters<typeof shoulderBorder>,
    IAutoMovieRigJointBall.IBorder,
    IAutoMovieModelReader.Finding
  >({
    name: "human.shoulderBorder",
    frozen: true,
    execute: (_current, { input }) => ({
      success: true,
      value: shoulderBorder(...input),
    }),
  });
  return (current) => (side, girdle) => {
    const result = border(current, {
      input: [side, girdle && {
        axes: [{ direction: girdle.axes[0]!.direction }],
        coupling: { from: girdle.coupling.from, rows: girdle.coupling.rows },
      }],
    });
    if (!result.success)
      throw new RangeError(result.errors.map(({ reason }) => reason).join("; "));
    return result.value;
  };
}
