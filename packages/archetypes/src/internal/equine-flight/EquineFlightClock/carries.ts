import type { IFlight } from "../EquineJump";

/**
 * Whether the jump's flight carries a swing: one that lifts before the held
 * phase and lands after it.
 * Parameter flight: The planned flight, if any.
 * Parameter liftoff: The swing's liftoff phase.
 * Parameter coming: The swing's landing phase.
 * Returns: True for a swing spanning the hold.
 */
export function carries(
  flight: IFlight | undefined,
  liftoff: number,
  coming: number,
): boolean {
  return (
    flight !== undefined && liftoff <= flight.phase && coming > flight.phase
  );
}
