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
    "bodyMesh" | "coordinates" | "owners" | "eyeMeshes" | "restBones" | "revision"
  > {
  /** Vermilion heights in millimetres. */
  readonly mouth: Pick<IAutoMovieHumanOralAnatomy, "upper" | "lower">;

  /** Prepared materials, read for the default skin base colour. */
  readonly model: Pick<IAutoMovieModel, "materials">;
}
