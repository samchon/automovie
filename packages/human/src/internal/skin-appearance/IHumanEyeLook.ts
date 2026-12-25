import type { IHumanEyePattern } from "./IHumanEyePattern";
import type { IHumanIrisPalette } from "./IHumanIrisPalette";

/** Everything that draws one eye. */
export interface IHumanEyeLook {
  readonly palette: IHumanIrisPalette;
  readonly pattern: IHumanEyePattern;

  /** Seed of the fibres, the vessels and the tissue. */
  readonly seed: number;
}
