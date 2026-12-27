import { orderTied } from "../moment-times/orderTied";
import type { IReading } from "./IReading";
import { addDuration } from "./addDuration";
import { isWholeStaging } from "./isWholeStaging";

/**
 * Put the keys of each coordinate one behind the other.
 *
 * Where the text tells their distance in time, that counts, else the order of the list. An instant
 * may be declared behind the statement that names it, so this comes after all statements were read.
 */
export function boundTracks(reading: IReading): void {
  const { moments, tracks, staging } = reading;
  // The bounds that are written here tie nothing.
  const durations: IReading["durations"] = [...reading.durations];
  for (const { address, moments: listed } of tracks) {
    const inTime: readonly number[] = orderTied({ moments, durations, listed }).map(
      (place: number): number => listed[place]!,
    );
    inTime.slice(1).forEach((moment: number, index: number): void => {
      const before: number = inTime[index]!;
      addDuration(
        reading,
        address,
        before,
        moment,
        isWholeStaging(reading, before, moment) ? 0 : staging.tolerance.time,
      );
    });
  }
}
