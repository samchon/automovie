import type { IAutoMovieTransform } from "@automovie/interface";

import type { IEnvironmentFinding } from "./IEnvironmentFinding";

/**
 * Whether a frame only turns about the world's `+Y`, as whatever people stand on
 * must.
 *
 * @param axis What has to stand upright.
 * @param frame Its world frame.
 * @param report Takes the finding on one that leans.
 */
export function standEnvironmentUpright(
  axis: string,
  frame: IAutoMovieTransform,
  report: (finding: IEnvironmentFinding) => void,
): boolean {
  const { rotation } = frame;
  if (rotation.x === 0 && rotation.z === 0) return true;
  report({
    kind: "site",
    axis,
    value: rotation,
    reason: "its frame leans, and people stand on it upright",
    fix: "turn it and what it stands on about +Y only",
  });
  return false;
}
