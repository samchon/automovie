import type { IHumanNailPlateParams } from "./IHumanNailPlateParams";

/** Nail proportions for one side, indexed from zero at the thumb or hallux. */
export interface IHumanRayPlates {
  /** Unmeasured rays retain the geometric estimates of the plate law. */
  readonly [ray: number]: IHumanNailPlateParams | undefined;
}
