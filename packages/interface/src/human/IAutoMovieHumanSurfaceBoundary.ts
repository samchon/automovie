/** Shared vertex addresses resolving one end of a generated loft chain. */
export type IAutoMovieHumanSurfaceBoundary =
  | IAutoMovieHumanSurfaceBoundary.IOwnRing
  | IAutoMovieHumanSurfaceBoundary.IInheritedRing
  | IAutoMovieHumanSurfaceBoundary.IPole
  | IAutoMovieHumanSurfaceBoundary.IRoot;

export namespace IAutoMovieHumanSurfaceBoundary {
  export interface IOwnRing {
    /** The chain owns the complete contact ring in its phase order. */
    kind: "own";
    /** Shared skin vertex indices. */
    ring: number[];
  }

  export interface IInheritedRing {
    /** The chain inherits directed arcs of its parent's contact ring. */
    kind: "inherited";
    /** Shared skin vertex indices in inherited ring order. */
    ring: number[];
  }

  export interface IPole {
    /** The chain end closes at its calibrated or inferred pole. */
    kind: "pole";
  }

  export interface IRoot {
    /**
     * The chain end is an appendage's root: generated in the chain's own
     * phases and joined to its base by a transition strip afterwards.
     */
    kind: "root";
  }
}
