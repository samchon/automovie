import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanParts,
} from "@automovie/interface";

/** Inputs shared by `human.jaw` and `human.skinSurface` for laying trunk and head once. */
export interface IHumanHeadLayoutKey {
  readonly joints: Readonly<Record<string, AutoMovieVector3Tuple>>;
  readonly measures: IAutoMovieHumanBodyMeasures;
  readonly head: IAutoMovieHumanHeadIdentity;
  readonly accuracyMm: number;
  readonly features?: readonly IAutoMovieHumanParts.IFeature[];
  readonly trunkSections?: readonly IAutoMovieHumanParts.ISection[];
}
