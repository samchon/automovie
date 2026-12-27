import type {
  IAutoMovieHumanEyeGlobeMeasures,
  IAutoMovieHumanPair,
} from "@automovie/interface";

/** Where the measures of the eyeballs stand in the head of a person. */
export interface IHumanEyeGlobeSource {
  readonly face?: { readonly eyeGlobe?: IAutoMovieHumanPair<IAutoMovieHumanEyeGlobeMeasures> };
}
