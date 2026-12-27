import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IPaddleBlade } from "./IPaddleBlade";

/** A paddle's blade along X, from its shoulder on the shaft outward. */
export interface IPaddleBladeBuild<D extends string> {
  /** The blade's id; its two halves are `<id>-left` and `<id>-right`. */
  id: string;

  /** Its outline. */
  outline: IPaddleBlade;

  /** The place along X where it grows out of the shaft, metres. */
  shoulder: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The way the blade points along X. */
  direction: -1 | 1;

  length: IAutoMovieModelDeclaration.IBind<number, D>;
  width: IAutoMovieModelDeclaration.IBind<number, D>;
  thickness: IAutoMovieModelDeclaration.IBind<number, D>;

  /** Diameter of the shaft that the blade's root grows out of. */
  shaft: IAutoMovieModelDeclaration.IBind<number, D>;

  /** The centre ridge's height over the blade's edges, metres. */
  ridge: IAutoMovieModelDeclaration.IBind<number, D>;
  color: string;

  /** How rough its finish is drawn, from 0 to 1. */
  roughness: number;
}
