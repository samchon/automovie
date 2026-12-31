import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IKeptFlights } from "./IKeptFlights";

/**
 * End the list of the flights of a compile, so that the next edition can take it over.
 *
 * Nobody asks for the flights of a body while it goes on as the edition before has moved it. They go on with that
 * movement, for the edition that plays the body again. All others of that edition are let go.
 *
 * A compile that failed has not asked for the flights behind its failure. So it hands on the list of the last whole
 * edition beside its own. That is one list however many editions fail in a row. Where none was whole, it is that of the
 * first one.
 *
 * @param props.edition The flights of the edition before, as that has closed them.
 * @param props.lent The intervals in which each body, named by its id, has the movement of the edition before. A flight
 *   belongs to the one in which it begins, and one that begins at an end belongs to what follows there.
 * @param props.isWhole Whether the compile came to its end.
 */
export function closeFlights(props: {
  readonly flights: IKeptFlights;
  readonly edition: IKeptFlights | undefined;
  readonly lent: ReadonlyMap<string, readonly IAutoMovieMotionInterval[]>;
  readonly isWhole: boolean;
}): void {
  const { flights, edition, lent, isWhole } = props;
  delete flights.before;
  if (edition === undefined) return;
  const isLent = (body: string, second: number): boolean =>
    lent.get(body)?.some(({ start, end }) => start <= second && second < end) ?? false;
  const { timed, departures } = edition;
  addUnasked(flights.timed, timed, ({ input }) => isLent(input.body, input.asked.begins));
  addUnasked(flights.departures, departures, ({ input }) => isLent(input.body, input.asked.interval.start));
  if (!isWhole) flights.whole = edition.whole ?? { timed, departures };
}

function addUnasked<Kept>(own: Kept[], before: readonly Kept[], goesOn: (one: Kept) => boolean): void {
  const asked: ReadonlySet<Kept> = new Set(own);
  own.push(...before.filter((one) => !asked.has(one) && goesOn(one)));
}
