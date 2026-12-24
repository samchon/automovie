import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Colours of the hairs of one head over the lightest one, which the material shows. */
export interface IHumanHairBlend {
  /**
   * Chance that a hair is white.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly share: number;

  /** Linear factors of a hair with pigment. */
  readonly pigment: AutoMovieVector3Tuple;

  /** Linear factors of a hair without. */
  readonly white: AutoMovieVector3Tuple;

  /** Linear factors of dyed hair, and where and how strongly it is dyed, null without dye. */
  readonly dye: {
    readonly colour: AutoMovieVector3Tuple;
    readonly strength: number;
    readonly from: number;
    readonly to: number;
  } | null;
}
