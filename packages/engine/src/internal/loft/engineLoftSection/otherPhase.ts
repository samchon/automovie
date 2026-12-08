import type {
  IAutoMovieLoftSectionConnectSpanMixed,
  IAutoMovieLoftSectionLegacy,
  IAutoMovieLoftSectionPhase,
} from "@automovie/interface";

import { phase as legacyPhase } from "../engineLoftSectionLegacy/phase";
import { phase as nativePhase } from "../engineLoftSectionNative/phase";
import { values } from "../engineLoftViewRead/values";
import { admitted } from "./admitted";
import { extension } from "./extension";

/**
 * Read a mixed span's opposite law at a station.
 *
 * It is the bound basis endpoint's quadratic extension or the view source it
 * names.
 */
export function otherPhase(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionPhase {
  if (span.basis.kind === "view")
    return nativePhase(admitted(values(span.basis, station)));
  const basis: IAutoMovieLoftSectionLegacy.IPrepared = extension(
    span,
    station,
    0,
  );
  return (phi: number): IAutoMovieLoftSectionPhase => legacyPhase(basis, phi);
}
