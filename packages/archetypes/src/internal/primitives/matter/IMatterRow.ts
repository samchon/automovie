import type { IMatterDensity } from "./IMatterDensity";
import type { IMatterLook } from "./IMatterLook";

/** One substance's contact material, density and estimated look. */
export interface IMatterRow {
  /** Contact material id known to the compiler. */
  readonly material: string;
  readonly density: IMatterDensity;
  readonly look: IMatterLook;
  /** Why a contact material differs from the substance name, where one exists. */
  readonly note?: string;
}
