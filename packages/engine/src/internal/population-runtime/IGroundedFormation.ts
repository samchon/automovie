import type {
  IAutoMovieFormationDesign,
  IAutoMovieFormationGrounding,
  IAutoMoviePlacementSummary,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

/** A formation bound to the terrain its members stand on. */
export interface IGroundedFormation {
  formation: IAutoMovieFormationDesign & IAutoMovieFormationGrounding;
  ground: IAutoMovieWorldSurface[];

  /** The finished summary, or null when terrain still has to relieve it. */
  footprint: IAutoMoviePlacementSummary | null;
}
