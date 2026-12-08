import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * World-frame anatomical landmarks defining the thumb metacarpal axis and the
 * target index metacarpal adduction line, mm.
 */
export interface IHumanNeutralThumbLandmarks {
  /** Thumb carpometacarpal (CMC) joint centre, mm. */
  readonly cmcOrigin: AutoMovieVector3Tuple;
  /** Thumb metacarpophalangeal (MCP) joint centre, mm. */
  readonly mcpOrigin: AutoMovieVector3Tuple;
  /** Hand/wrist proximal origin for the index metacarpal ray, mm. */
  readonly handOrigin: AutoMovieVector3Tuple;
  /** Index metacarpophalangeal (MCP) joint centre, mm. */
  readonly indexMcpOrigin: AutoMovieVector3Tuple;
}
