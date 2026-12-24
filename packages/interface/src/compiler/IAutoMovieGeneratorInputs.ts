import type {
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
} from "../garment";
import type {
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanInput,
} from "../human";

/**
 * What each generator takes, by the type of its declaration.
 *
 * A generator makes its body or cloth from an input of its own where a model states
 * parts. This is an open list: a package that has a generator adds its input here and
 * registers the generator with its session.
 *
 *     declare module "@automovie/interface" {
 *       interface IAutoMovieGeneratorInputs {
 *         horse: IHorseInput; // its `type` is "horse"
 *       }
 *     }
 */
export interface IAutoMovieGeneratorInputs {
  /** A realistic person, by measures. */
  human: IAutoMovieHumanInput;

  /** The skin of a person. */
  skin: IAutoMovieHumanConstructionInput;

  /** A cut garment. */
  garment: IAutoMovieGarmentDeclaration;

  /** What a wearer has on. */
  dressing: IAutoMovieDressing;
}
