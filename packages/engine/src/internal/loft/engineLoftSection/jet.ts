import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionConnectSpanMixed,
  IAutoMovieLoftSectionJet,
} from "@automovie/interface";

import { read } from "../engineLoftSectionBoundary/read";
import { jet as sectionJet } from "../engineLoftSectionNative/jet";
import { jets } from "../engineLoftViewRead/jets";
import type { Owner } from "./Owner";
import type { Weight } from "./Weight";
import { admitted } from "./admitted";
import { familyJet } from "./familyJet";
import { jetProduct } from "./jetProduct";
import { nativeJet } from "./nativeJet";
import { otherJet } from "./otherJet";
import { present } from "./present";
import { owner } from "./types/owner";
import { weight } from "./types/weight";

/**
 * Prepare the second-order section jet reader at a station.
 *
 * Returns `null` for a chain without explicit section sources or a station
 * without an owner.
 */
export function jet(
  chain: IAutoMovieLoftChain,
  station: number,
): ((phi: number) => IAutoMovieLoftSectionJet) | null {
  if (!present(chain)) return null;
  const selected: Owner | null = owner(chain, station);
  if (selected === null) return null;
  if (selected.kind === "source")
    return sectionJet(admitted(jets(selected.data, station)));
  if (selected.kind === "family") return familyJet(selected.field);
  if (selected.span.kind === "native")
    return sectionJet(admitted(read(selected.span.law, station)));
  const mixed: IAutoMovieLoftSectionConnectSpanMixed = selected.span;
  const w: Weight = weight(mixed, station);
  if (
    w[0] === 0 &&
    mixed.basis.kind === "endpoint" &&
    station === mixed.basis.binding.station
  )
    return familyJet(mixed.basis.field);
  // A weight held at one end, flat, reads that law alone: its station derivatives carry no blend term.
  if (w[1] === 0 && w[2] === 0 && w[3] === 0) return nativeJet(mixed, station);
  const other: (phi: number) => IAutoMovieLoftSectionJet = otherJet(
    mixed,
    station,
  );
  if (w[0] === 0 && w[2] === 0 && w[3] === 0) return other;
  const native: (phi: number) => IAutoMovieLoftSectionJet = nativeJet(
    mixed,
    station,
  );
  return (phi: number): IAutoMovieLoftSectionJet =>
    jetProduct(native(phi), other(phi), w);
}
