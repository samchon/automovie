import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

/** What a hairline reads of a prepared skin. */
export interface IHumanHairlineSkin extends Pick<
  IAutoMovieHumanPreparedSkin,
  "bodyMesh" | "coordinates" | "owners"
> {
  /** The chin, which closes the head from below. */
  readonly mouth: Pick<IAutoMovieHumanPreparedSkin["mouth"], "menton">;
}
