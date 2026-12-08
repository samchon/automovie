import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Orthonormal in-plane longitudinal (`[0]`) and transverse (`[1]`) spread axes
 * for the hand (metacarpal plane) and foot (sole plane), each expressed in its
 * own segment frame.
 */
export interface IHumanExtremityAxes {
  /** Hand longitudinal (wrist-to-middle-MCP) and transverse (pinky-to-index-MCP) unit axes. */
  readonly hand: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  /** Foot longitudinal (ankle-to-foot-end projected onto sole) and transverse (little-to-big-MTP) unit axes. */
  readonly foot: readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple];
}
