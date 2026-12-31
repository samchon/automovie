import type { IKeptFlights } from "./IKeptFlights";

/**
 * Begin the list of the flights of a compile, with those that the edition before lends.
 *
 * An edition that failed lends its own, and those of the last whole one too. A corrected declaration often asks for
 * these again.
 */
export function openFlights(edition: IKeptFlights | undefined): IKeptFlights {
  if (edition === undefined) return { timed: [], departures: [] };
  const { timed, departures, whole } = edition;
  return {
    timed: [],
    departures: [],
    before: whole === undefined
      ? { timed, departures }
      : {
          timed: [...new Set([...timed, ...whole.timed])],
          departures: [...new Set([...departures, ...whole.departures])],
        },
  };
}
