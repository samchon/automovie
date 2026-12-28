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
  if (tracks.length === 0) return;
  const clock = orderTied.prepare(moments, reading.durations);
  for (const { address, moments: listed, ordered } of tracks) {
    const inTime: readonly number[] = ordered !== undefined ? listed : clock.order(listed).map(
      (place: number): number => listed[place]!,
    );
    inTime.slice(1).forEach((moment: number, index: number): void => {
      const before: number = inTime[index]!;
      addDuration(
        reading,
        address,
        before,
        moment,
        isWholeStaging(reading, before, moment) ? 0 : Math.max(
          ordered ?? 0,
          clock.separation(before, moment, staging.tolerance.time),
        ),
      );
    });
  }
}
