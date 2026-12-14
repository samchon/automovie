import type { Family } from "./Family";

/** Station owner holding an endpoint family. */
export interface ILoftFamilyOwner {
  kind: "family";
  field: Family;
}
