import type { ICarBodyLayout } from "./ICarBodyLayout";

/**
 * A van's bulkhead station, its face toward the cargo: its middle pillar,
 * behind the front seats' backrests, so the cargo space and the sliding
 * door's opening begin there.
 * Parameter l: The layout.
 * Returns: The station, metres along `+Z`.
 */
export function bulkheadCarBody(l: ICarBodyLayout): number {
  return l.pillar;
}
