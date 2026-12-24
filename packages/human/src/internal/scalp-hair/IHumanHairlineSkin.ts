import type { IAutoMovieBone, IAutoMovieHelperBone, IAutoMovieHumanPreparedSkin } from "@automovie/interface";

/** What a hairline reads of a prepared skin. */
export interface IHumanHairlineSkin extends Pick<
  IAutoMovieHumanPreparedSkin,
  "bodyMesh" | "coordinates" | "owners"
> {
  /** The joints by what they hang on. */
  readonly skeleton: {
    readonly bones: readonly Pick<IAutoMovieBone, "bone" | "parent">[];
    readonly helpers?: readonly Pick<IAutoMovieHelperBone, "bone" | "parent">[];
  };
  /** The chin, which closes the head from below. */
  readonly mouth: Pick<IAutoMovieHumanPreparedSkin["mouth"], "menton">;
}
