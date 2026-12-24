import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModel,
} from "@automovie/interface";

/**
 * Immutable prepared rest generation read by the appearance layer. The
 * frontal axis is +X, up is +Y and wearer right is +Z, in metres.
 */
export interface IHumanSkinAppearanceSkin
  extends Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "lidMargins" | "owners" | "eyeMeshes" | "restBones" | "revision"
  > {
  /**
   * Vermilion heights and border in millimetres, and the places that register
   * the face. Without all of the places the face keeps the ordinary skin.
   */
  readonly mouth: Pick<IAutoMovieHumanOralAnatomy, "lower" | "upper" | "vermilion"> &
    Partial<Pick<IAutoMovieHumanOralAnatomy, "stomion" | "width" | "subnasale" | "menton">>;

  /** Prepared materials, read for the default skin base colour. */
  readonly model: Pick<IAutoMovieModel, "materials">;
}
