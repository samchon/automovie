import type { IPracticalLightRefusal } from "./IPracticalLightRefusal";

/** A practical light binding the staged scene refuses. */
export interface IPracticalLightRefused {
  success: false;

  /** The binding's findings, in filing order. */
  refusals: IPracticalLightRefusal[];
}
