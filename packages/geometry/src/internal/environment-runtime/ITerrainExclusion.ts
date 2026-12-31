import type { IAutoMovieVector3 } from "@automovie/interface";

/** A part of a terrain that plants keep out of. */
export interface ITerrainExclusion {
  /** Its outline in the world. */
  ring: IAutoMovieVector3[];
  /** Interior islands on which the exclusion does not apply. */
  holes?: IAutoMovieVector3[][];

  /** The water that covers it, in which a plant may stand that asks for it. */
  water?: {
    /** The water's place in the declaration of the terrain. */
    path: readonly string[];
    /** How deep its bed lies, metres, where that is stated. */
    depth: number | undefined;
  };
}
