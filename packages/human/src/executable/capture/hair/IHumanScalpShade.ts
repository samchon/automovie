import type { IHumanAppearanceFinding } from "../../../internal/appearance-model/IHumanAppearanceFinding";
import type { IHumanScalpHair } from "../../../internal/scalp-hair";

/** Light that the shown cut leaves on one drawn body. */
export interface IHumanScalpShade {
  /** Darken the body under a cut, or return its own colours for null. */
  show(crop: IHumanScalpHair | null): readonly IHumanAppearanceFinding[];
}
