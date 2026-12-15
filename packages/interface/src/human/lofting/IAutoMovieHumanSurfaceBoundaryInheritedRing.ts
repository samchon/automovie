/** A chain end that inherits directed arcs of its parent's contact ring. */
export interface IAutoMovieHumanSurfaceBoundaryInheritedRing {
  /** The chain inherits directed arcs of its parent's contact ring. */
  kind: "inherited";
  /** Shared skin vertex indices in inherited ring order. */
  ring: number[];
}
