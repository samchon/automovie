import type { IAutoMovieHumanConstruction } from "@automovie/interface";

/** The two dental arches and tongue of one registered mouth. */
export interface IHumanMouthAssembly {
  /** Enamel and gingiva separated at the material seam of a merged arch. */
  arch: (
    jaw: "upper" | "lower",
  ) => [IAutoMovieHumanConstruction.IPiece, IAutoMovieHumanConstruction.IPiece];
  /** Detached tongue without preparing either arch. */
  tongue: () => IAutoMovieHumanConstruction.IPiece;
  /** All five material surfaces in skin binding order. */
  assemble: () => IAutoMovieHumanConstruction.IPiece[];
}
