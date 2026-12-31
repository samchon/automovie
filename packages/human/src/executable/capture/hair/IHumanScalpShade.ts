import type { IHumanAppearanceFinding } from "../../../internal/appearance-model/IHumanAppearanceFinding";
import type { IHumanHairDraw } from "./IHumanHairDraw";

/** Light that the shown cut leaves on one drawn body. */
export interface IHumanScalpShade {
  /** Shade and tint the body under a cut, or return its own colours for null. */
  show(draw: IHumanHairDraw | null): readonly IHumanAppearanceFinding[];
}
