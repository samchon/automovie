import type { IAutoMovieHumanSurfaceBoundaryInheritedRing } from "./IAutoMovieHumanSurfaceBoundaryInheritedRing";
import type { IAutoMovieHumanSurfaceBoundaryOwnRing } from "./IAutoMovieHumanSurfaceBoundaryOwnRing";
import type { IAutoMovieHumanSurfaceBoundaryPole } from "./IAutoMovieHumanSurfaceBoundaryPole";
import type { IAutoMovieHumanSurfaceBoundaryRoot } from "./IAutoMovieHumanSurfaceBoundaryRoot";

/** Shared vertex addresses resolving one end of a generated loft chain. */
export type IAutoMovieHumanSurfaceBoundary =
  | IAutoMovieHumanSurfaceBoundaryOwnRing
  | IAutoMovieHumanSurfaceBoundaryInheritedRing
  | IAutoMovieHumanSurfaceBoundaryPole
  | IAutoMovieHumanSurfaceBoundaryRoot;
