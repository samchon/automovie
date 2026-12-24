
import { control } from "./control";
import { matches } from "./matches";
import { valid } from "./valid";
import type { IAutoMovieLoftSectionBoundary } from "../../../geometry/loft/IAutoMovieLoftSectionBoundary";

/**
 * Check a bridge's generating-law coefficients at a station.
 *
 * Returns the refusal, or `null`. No derivative is evaluated.
 */
export function admit(
  bridge: IAutoMovieLoftSectionBoundary.IBridge,
  station: number,
): string | null {
  const [a, b]: readonly [
    IAutoMovieLoftSectionBoundary.IEnd,
    IAutoMovieLoftSectionBoundary.IEnd,
  ] = bridge.ends;
  if (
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
