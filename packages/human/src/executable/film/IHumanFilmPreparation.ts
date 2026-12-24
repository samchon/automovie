import type {
  IAutoMovieGarmentLevel,
  IAutoMovieHumanBindBone,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { AutoMovieHumanModel } from "../../model/AutoMovieHumanModel";
import type { IHumanFilmDeclaration } from "./IHumanFilmDeclaration";

/** Everything that the film reads while it plays. */
export interface IHumanFilmPreparation {
  readonly human: IAutoMovieHumanInput;
  readonly declaration: IHumanFilmDeclaration;

  /** The performance with the placements of the polygon man. */
  readonly performance: IAutoMoviePerformanceReader;
  readonly production: IAutoMovieProductionReader;

  /** The person's clothes, from the full cloth to the coarsest certified one. */
  readonly levels: readonly IAutoMovieGarmentLevel[];

  /** The skeleton that the performance turns. */
  readonly humanoid: IAutoMovieSkeleton;

  /** Rest bones of the polygon man. */
  readonly bones: readonly IAutoMovieHumanBindBone[];

  /** Which of the polygon man's segments can collide. */
  readonly contacts: AutoMovieHumanModel.IPolygonContactProfile;
}
