import type { IEquineJumpFlight } from "./IEquineJumpFlight";

/**
 * Whether the jump's flight carries a swing: one that lifts before the held
 * phase and lands after it.
 * @param flight The planned flight, if any.
 * @param liftoff The swing's liftoff phase.
 * @param coming The swing's landing phase.
 * @returns True for a swing spanning the hold.
 */
export function carriesEquineFlightClock(
  flight: Pick<IEquineJumpFlight, "phase"> | undefined,
  liftoff: number,
  coming: number,
): boolean {
  return (
    flight !== undefined && liftoff <= flight.phase && coming > flight.phase
  );
}
