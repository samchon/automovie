import type { IHumanAppearanceChoice } from "./IHumanAppearanceChoice";

/** One named inspection look within the straight-card domain. */
export interface IHumanAppearanceLook {
  readonly name: string;
  readonly choice: IHumanAppearanceChoice;
}
