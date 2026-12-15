import type {
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Target as AutoMovieMotionHumanAuditTangleModelTarget } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/Target";
import type { IAcrossResult } from "./IAcrossResult";

/**
 * How deep segment `i` of one body's probes lie in a segment of another body,
 * which shares no reference with it, and how far that can grow before it
 * exceeds a depth already recorded.
 * Parameter probes: Segment `i`'s probes, in its frame.
 * Returns: The reader, at segment `i` as placed and the other segment's depths
 * at the same pose, of `depth`, metres, the deepest probe, zero outside;
 * `base`, metres, such that while the two segments travel less than `base +
 * K` the depth stays at or below any `K` of zero or more.
 */
export function prepareAcross(
  probes: readonly IAutoMovieVector3[],
): (
  mine: IAutoMovieMotionHumanColliders.IPlaced,
  target: AutoMovieMotionHumanAuditTangleModelTarget,
) => IAcrossResult {
  // Keep the pair's two private output arrays between samples. Check
  // them out before calling the target so nested readings are isolated.
  let roomBuffer: Float64Array | undefined;
  let depthBuffer: Float64Array | undefined;
  return (
    mine: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModelTarget,
  ): IAcrossResult => {
    const room: Float64Array = roomBuffer ?? new Float64Array(probes.length);
    const out: Float64Array = depthBuffer ?? new Float64Array(probes.length);
    roomBuffer = undefined;
    depthBuffer = undefined;
    const depths: Float64Array = target(probes, mine, room, out);
    let depth: number = 0;
    let grows: number = -Infinity;
    for (let k: number = 0; k < depths.length; k++) {
      depth = Math.max(depth, depths[k]!);
      grows = Math.max(grows, Math.min(depths[k]!, room[k]!));
    }
    roomBuffer = room;
    depthBuffer = out;
    return { depth, base: -grows };
  };
}
