import type { AutoMovieHumanSide } from "@automovie/interface";

import type { ITapDanceFlightsKey } from "./ITapDanceFlightsKey";
import type { ITapDanceFlightsFlight } from "./ITapDanceFlightsFlight";

/**
 * A dance's flights: the spans where neither foot bears between its keys, from
 * the end of the borne spans covered so far to the next borne key, each bearing
 * key bearing from its arrival to its leave, cut at the dance's end.
 * Parameter keys: Each foot's keys.
 * Parameter end: The dance's last second.
 * Returns: The flights, in order.
 */
export function tapDanceFlights(
  keys: Record<AutoMovieHumanSide, readonly ITapDanceFlightsKey[]>,
  end: number,
): ITapDanceFlightsFlight[] {
  function spans(
    list: readonly ITapDanceFlightsKey[],
  ): ITapDanceFlightsFlight[] {
    return list
      .filter((k: ITapDanceFlightsKey): boolean => k.bears)
      .map(
        (k: ITapDanceFlightsKey): ITapDanceFlightsFlight => ({
          start: k.time,
          end: Math.min(end, k.leave),
        }),
      );
  }
  const borne: ITapDanceFlightsFlight[] = [
    ...spans(keys.left),
    ...spans(keys.right),
  ].sort(
    (a: ITapDanceFlightsFlight, b: ITapDanceFlightsFlight): number =>
      a.start - b.start,
  );
  const flights: ITapDanceFlightsFlight[] = [];
  let covered: number = 0;
  for (const span of borne) {
    if (span.start > covered + 1e-9)
      flights.push({ start: covered, end: span.start });
    covered = Math.max(covered, span.end);
  }
  return flights;
}
