import type { IKeptDeparture } from "./IKeptDeparture";
import type { IKeptFlight } from "./IKeptFlight";

/**
 * The flights that one compile of a staging has found, for whoever asks for one with the same values again.
 *
 * A leg is played again at other seconds or with other loads, several questions look at one departure, and an edit
 * leaves many flights as they were, even where it moves them into another leg. Each flight stands beside all that it
 * was asked with, and only equal values give it again. So all legs share one list. Whoever finds one adds it here, and
 * whoever takes one of `before` does so too. `closeFlights` adds those of bodies that go on as the edition before has
 * moved them. So what no body of an edition needs is gone with it.
 */
export interface IKeptFlights {
  /** Flights of which the time was asked. */
  readonly timed: IKeptFlight[];

  /** Departures under influences. */
  readonly departures: IKeptDeparture[];

  /** Those that the edition before lends. Absent when the list was closed, so that no chain of editions is kept. */
  before?: Pick<IKeptFlights, "timed" | "departures">;

  /** Those of the last whole edition, beside the ones of an edition that failed. Absent on a whole one. */
  whole?: Pick<IKeptFlights, "timed" | "departures">;
}
