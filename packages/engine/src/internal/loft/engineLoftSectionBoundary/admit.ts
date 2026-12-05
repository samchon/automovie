import type { IAutoMovieLoftSectionBoundary } from "@automovie/interface";

import { valid } from "./valid";
import { control } from "./control";
import { matches } from "./matches";

/**
 * Check a bridge's generating-law coefficients at a station.
 *
 * Returns the refusal, or `null`. No derivative is evaluated.
 */
export function admit(
  bridge: IAutoMovieLoftSectionBoundary.IBridge,
  station: number,
): string | null {
  if (
    bridge === null ||
    bridge === undefined ||
    bridge.kind !== "native" ||
    bridge.ends.length !== 2 ||
    bridge.controls.length !== 2
  )
    return "The present native continuation law is malformed.";
  const [a, b]: readonly [
    IAutoMovieLoftSectionBoundary.IEnd,
    IAutoMovieLoftSectionBoundary.IEnd,
  ] = bridge.ends;
  if (
    a === null ||
    a === undefined ||
    b === null ||
    b === undefined ||
    !valid(a.inputs) ||
    !valid(b.inputs) ||
    !control(bridge.controls[0]) ||
    !control(bridge.controls[1]) ||
    b.station <= a.station ||
    station < a.station ||
    station > b.station
  )
    return "The native continuation has malformed endpoint data or an outside station.";
  if (
    !matches(a.inputs, bridge.controls[0]) ||
    !matches(b.inputs, bridge.controls[1])
  )
    return "The native continuation's transformed controls differ from its exact source endpoints.";
  return null;
}
