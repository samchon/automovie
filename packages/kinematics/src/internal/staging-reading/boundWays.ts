import type { IReading } from "./IReading";
import { addDuration } from "./addDuration";
import { tieMoments } from "./tieMoments";

/**
 * Give each approach the time that its way takes at least. One that sets out at the very moment
 * of its wish has no way, so it asks for no time.
 *
 * What ties two moments may be declared behind the statement that names them, so this comes after
 * all statements were read.
 */
export function boundWays(reading: IReading): void {
  const { approaches, staging } = reading;
  if (approaches.length === 0) return;
  const isOneMoment = tieMoments(reading);
  for (const { address, from, to, later } of approaches)
    addDuration(reading, address, from, to, later + (isOneMoment(from, to) ? 0 : staging.tolerance.time));
}
