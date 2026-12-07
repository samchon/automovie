import { QUATERNION_NLERP_DOT_THRESHOLD } from "../internal/rotation/QUATERNION_NLERP_DOT_THRESHOLD";

/**
 * Shortest-arc endpoint dot product above which quaternion interpolation uses
 * normalized linear interpolation. Sampler and component-extrema validation
 * share the boundary; equality uses SLERP.
 */
export const AutoMovieEngineQuaternionNlerpDotThreshold: number =
  QUATERNION_NLERP_DOT_THRESHOLD;
