import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** The mass centre of a body with those that it bears, at one instant. */
export interface IBodyCentre {
  /** Where it is under the change and the rate shown last, and what bounds it. */
  read(): IBodyCentre.IState;
  /** Ask the next solves for a level place of it, or for none. */
  aim(place: Vector | null): void;
  /** The place asked for last. */
  aimed(): Vector | null;
}

/** Companion types of {@link IBodyCentre}. */
export namespace IBodyCentre {
  export interface IState {
    readonly at: Vector;
    readonly edges: readonly IEdge[];
    /** Metres that its capture point is outside of the support, zero or less where no step is needed. */
    readonly outside: number;
  }
  /**
   * A bound on a shift `s` of the centre and its rate `s'`:
   * `beyond + dot(normal, s + seconds s') <= 0`.
   */
  export interface IEdge {
    readonly normal: Vector;
    readonly seconds: number;
    readonly beyond: number;
  }
}
