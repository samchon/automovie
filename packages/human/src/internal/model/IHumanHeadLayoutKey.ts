import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

/** Anatomical inputs for the jaw and the independently constructed skin. */
export interface IHumanHeadLayoutKey {
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly measures: IAutoMovieHumanBodyMeasures;
  readonly head: IAutoMovieHumanHeadIdentity;
  readonly accuracyMm: number;
  readonly features?: readonly IAutoMovieHumanParts.IFeature[];
  readonly trunkSections?: readonly IAutoMovieHumanParts.ISection[];
}
