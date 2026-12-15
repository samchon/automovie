import type { IAutoMovieTrack } from "@automovie/interface";


/**
 * Preserve the existing imported-node rotation-track input.
 */
export function importedNodeMotionTestRotation(
  node: string,
  times: number[],
  values: number[],
): IAutoMovieTrack {
  return {
    channel: { kind: "node", node, path: "rotation" },
    times,
    values,
    interpolation: "linear",
  };
}
