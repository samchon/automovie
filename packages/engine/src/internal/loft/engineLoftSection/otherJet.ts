import type {
  IAutoMovieLoftSectionConnectSpanMixed,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSectionLegacy,
} from "@automovie/interface";

import { jet as legacyJet } from "../engineLoftSectionLegacy/jet";
import { jet as nativeJet } from "../engineLoftSectionNative/jet";
import { jets } from "../engineLoftViewRead/jets";
import { admitted } from "./admitted";
import { extension } from "./extension";

/** Read a mixed span's opposite law jets at a station. */
export function otherJet(
  span: IAutoMovieLoftSectionConnectSpanMixed,
  station: number,
): (phi: number) => IAutoMovieLoftSectionJet {
  if (span.basis.kind === "view")
    return nativeJet(admitted(jets(span.basis, station)));
  const basis: IAutoMovieLoftSectionLegacy.IPrepared = extension(
    span,
    station,
    2,
  );
  return (phi: number): IAutoMovieLoftSectionJet => legacyJet(basis, phi);
}
