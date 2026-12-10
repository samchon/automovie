import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportFlight as IFlight } from "./IPrepareHumanKeyedSupportFlight";

/**
 * Admit a keyed support's flights on its clock, in time order: each lands
 * after it takes off, overlaps no other, holds no bearing contact, and leaves
 * from a contact that ends at its take-off onto one that starts at its
 * landing.
 */
export function prepareHumanKeyedSupportFlights<Instant extends string>(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  flights: readonly IAutoMovieMotionHumanBase.ISupportFlight<Instant>[],
  contacts: readonly IHumanKeyedSupportContact[],
): readonly IFlight[] {
  const admitted: IFlight[] = flights
    .map((flight: IAutoMovieMotionHumanBase.ISupportFlight<Instant>, index: number): IFlight => {
      const start: number = phases.time(flight.start);
      const end: number = phases.time(flight.end);
      if (!(start < end))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: `flights[${index}]`, value: [start, end],
          reason: "a flight must land after it takes off",
          fix: "name a landing instant after the take-off",
        });
      return { index, start, end };
    })
    .sort((a: IFlight, b: IFlight): number => a.start - b.start);
  admitted.forEach((flight: IFlight, i: number): void => {
    const before: IFlight | undefined = admitted[i - 1];
    if (before !== undefined && flight.start < before.end)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: `flights[${flight.index}]`, value: [flight.start, flight.end],
        reason: `the flight overlaps flights[${before.index}]`,
        fix: "land each flight before the next takes off",
      });
    const bearing: IHumanKeyedSupportContact | undefined = contacts.find(
      (contact: IHumanKeyedSupportContact): boolean =>
        contact.start < flight.end && flight.start < contact.end,
    );
    if (bearing !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: `flights[${flight.index}]`, value: [flight.start, flight.end],
        reason: `contacts[${bearing.index}] bears inside the flight`,
        fix: "end every contact at the take-off and start the landing's at the landing",
      });
    if (!contacts.some((contact: IHumanKeyedSupportContact): boolean => contact.end === flight.start))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: `flights[${flight.index}]`, value: flight.start,
        reason: "no contact ends at the take-off, so nothing launches the flight",
        fix: "end the take-off's contacts at the flight's start",
      });
    if (!contacts.some((contact: IHumanKeyedSupportContact): boolean => contact.start === flight.end))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter", axis: `flights[${flight.index}]`, value: flight.end,
        reason: "no contact starts at the landing, so nothing catches the flight",
        fix: "start the landing's contacts at the flight's end",
      });
  });
  return admitted;
}
