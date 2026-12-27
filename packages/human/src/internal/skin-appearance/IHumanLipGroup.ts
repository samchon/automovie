import type { IHumanPigmentFit } from "./IHumanPigmentFit";

/** Pigments of the lip and the skin of one measured group. */
export interface IHumanLipGroup {
  readonly lip: IHumanPigmentFit;
  readonly skin: IHumanPigmentFit;
}
