import type { IPreparedFlights } from "./IPreparedFlights";

/** Read several batches of flights as one, their events in film order. */
export function mergeFlights(batches: readonly IPreparedFlights[]): IPreparedFlights {
  const [only] = batches;
  if (only && batches.length === 1) return only;
  return {
    releases: new Map(batches.flatMap(({ releases }) => [...releases])),
    launches: batches.flatMap(({ launches }) => launches),
    interactions: batches.flatMap(({ interactions }) => interactions).sort((a, b) => a.filmSecond - b.filmSecond),
    meetings: new Map(batches.flatMap(({ meetings }) => [...meetings ?? []])),
    read: (instant) => batches.flatMap((batch) => batch.read(instant)),
  };
}
