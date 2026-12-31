import type {
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModel,
} from "@automovie/interface";

import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";

/**
 * Immutable prepared rest generation read by the appearance layer. The
 * frontal axis is +X, up is +Y and wearer right is +Z, in metres.
 */
export interface IHumanSkinAppearanceSkin
  extends Pick<
    IAutoMovieHumanPreparedSkin,
    "bodyMesh" | "coordinates" | "owners" | "eyeMeshes" | "restBones" | "revision" | "stationSpans"
  > {
  /** Construction addresses on the unsplit body. */
  readonly surfaceNet?: IHumanSurfaceNet;
  /**
   * Vermilion heights and border in millimetres, and the places that register
   * the face. Without all of the places the face keeps the ordinary skin.
   */
  readonly mouth: Pick<IAutoMovieHumanOralAnatomy, "lower" | "upper" | "vermilion"> &
    Partial<Pick<IAutoMovieHumanOralAnatomy, "stomion" | "width" | "subnasale" | "menton">>;

  /** Prepared materials, read for the colour of the lining, `human.mucosa`. Without it the lining takes the usual one. */
  readonly model: Pick<IAutoMovieModel, "materials">;
}
