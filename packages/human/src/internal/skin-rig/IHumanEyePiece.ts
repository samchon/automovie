import type { IHumanEyeGlobe } from "../skin-appearance/IHumanEyeGlobe";
import type { IHumanSkinPiece } from "./IHumanSkinPiece";

/** A globe that turns with an eye. The lids go round it. */
export interface IHumanEyePiece extends Pick<
  IHumanSkinPiece,
  "name" | "positions" | "indices"
> {
  /** The eye that carries the globe. */
  readonly joint: "leftEye" | "rightEye";

  /** The iris that is painted on it. Without it the globe is white. */
  readonly iris?: {
    /** The side whose pattern it shows. */
    readonly side: "left" | "right";

    /** Measures that place the iris and the pupil. Without them the mean of adults holds. */
    readonly globe?: IHumanEyeGlobe.IDimensions;
  };
}
