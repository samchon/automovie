import type { IAutoMovieLoftChain } from "@automovie/interface";

import { prepare } from "../engineLoftSectionBasis/prepare";
import type { Basis } from "./Basis";
import type { ILoftSectionBasis } from "../engineLoftSectionBasis/ILoftSectionBasis";

/** Capture a complete basis endpoint as functions, not phase samples. */
export function captureBasis(
  chain: IAutoMovieLoftChain,
  station: number,
): Basis {
  const prepared: ILoftSectionBasis.IPrepared = prepare(
    chain,
    station,
    2,
  );
  if (prepared.kind !== "jet")
    throw new Error("The endpoint has no actual complete physical basis2.");
  return { kind: "basis", order: prepared.order, rows: prepared.rows };
}
