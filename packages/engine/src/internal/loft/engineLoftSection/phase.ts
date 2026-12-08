import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionConnectSpanMixed,
  IAutoMovieLoftSectionPhase,
} from "@automovie/interface";

import { values as boundaryValues } from "../engineLoftSectionBoundary/values";
import { phase as sectionPhase } from "../engineLoftSectionNative/phase";
import { values as viewValues } from "../engineLoftViewRead/values";
import type { Owner } from "./Owner";
import type { Weight } from "./Weight";
import { admitted } from "./admitted";
import { familyPhase } from "./familyPhase";
import { nativePhase } from "./nativePhase";
import { otherPhase } from "./otherPhase";
import { phaseProduct } from "./phaseProduct";
import { present } from "./present";
import { owner } from "./types/owner";
import { weight } from "./types/weight";

/**
 * Prepare the section phase reader at a station.
 *
 * Returns `null` for a chain without explicit section sources or a station
 * without an owner.
 */
export function phase(
  chain: IAutoMovieLoftChain,
  station: number,
): ((phi: number) => IAutoMovieLoftSectionPhase) | null {
  if (!present(chain)) return null;
  const selected: Owner | null = owner(chain, station);
  if (selected === null) return null;
  if (selected.kind === "source")
    return sectionPhase(admitted(viewValues(selected.data, station)));
  if (selected.kind === "family") return familyPhase(selected.field);
  const span: Owner & { kind: "span" } = selected;
  if (span.span.kind === "native")
    return sectionPhase(admitted(boundaryValues(span.span.law, station)));
  const mixed: IAutoMovieLoftSectionConnectSpanMixed = span.span;
  const w: Weight = weight(mixed, station);
  if (
    w[0] === 0 &&
    mixed.basis.kind === "endpoint" &&
    station === mixed.basis.binding.station
  )
    return familyPhase(mixed.basis.field);
  if (w[1] === 0) return nativePhase(mixed, station);
  const other: (phi: number) => IAutoMovieLoftSectionPhase = otherPhase(
    mixed,
    station,
  );
  if (w[0] === 0) return other;
  const native: (phi: number) => IAutoMovieLoftSectionPhase = nativePhase(
    mixed,
    station,
  );
  return (phi: number): IAutoMovieLoftSectionPhase =>
    phaseProduct(native(phi), other(phi), w);
}
