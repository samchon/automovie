import type { IHumanDigitForm } from "./IHumanDigitForm";

/** What tells one digit from its neighbours, which share the form of its skin. */
export interface IHumanDigitTraits extends Omit<IHumanDigitForm, "skin"> {
  /** Girth against that of the shared form. */
  readonly girth: number;
  /** Depth against breadth, compared with the shared form. Without it both are alike. */
  readonly ratio?: number;
  /** How much farther its skin lies in front of the bones, as a share of the mean radius. */
  readonly front?: number;
}
