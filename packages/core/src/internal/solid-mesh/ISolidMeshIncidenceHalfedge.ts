import type { AutoMovieVector2Tuple } from "@automovie/interface";

/** A directed incidence, with its endpoint's explicit cover image. */
export interface ISolidMeshIncidenceHalfedge {
  /** Original source vertex ID. */
  from: number;

  /** Original target vertex ID. */
  to: number;

  /** Relative period turn from source to target. */
  turn: number;

  /** Oppositely directed incidence of the same subconstraint. */
  twin: number;

  /** Lifted target used for angular order at its source. */
  end: Readonly<AutoMovieVector2Tuple>;
}
