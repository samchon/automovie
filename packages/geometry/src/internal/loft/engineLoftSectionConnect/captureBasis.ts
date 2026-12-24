import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { ILoftSectionBasis } from "../engineLoftSectionBasis/ILoftSectionBasis";
import { prepare } from "../engineLoftSectionBasis/prepare";
import type { Basis } from "./Basis";

/** Capture a complete basis endpoint as functions, not phase samples. */
export function captureBasis(
  chain: IAutoMovieLoftChain,
  station: number,
): Basis {
  const prepared: ILoftSectionBasis.IPrepared = prepare(chain, station, 2);
  if (prepared.kind !== "jet")
    throw new Error("The endpoint has no actual complete physical basis2.");
  return { kind: "basis", order: prepared.order, rows: prepared.rows };
}
