import type {
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSectionLegacy,
} from "@automovie/interface";

import { jet as legacyJet } from "../engineLoftSectionLegacy/jet";
import { jet as nativeJet } from "../engineLoftSectionNative/jet";
import type { Family } from "./Family";

/** Read a retained endpoint family's complete local jet. */
export function familyJet(
  field: Family,
): (phi: number) => IAutoMovieLoftSectionJet {
  if (field.kind === "native") return nativeJet(field.inputs);
  const basis: IAutoMovieLoftSectionLegacy.IPrepared = {
    kind: "jet",
    order: field.order,
    rows: field.rows,
  };
  return (phi: number): IAutoMovieLoftSectionJet => legacyJet(basis, phi);
}
