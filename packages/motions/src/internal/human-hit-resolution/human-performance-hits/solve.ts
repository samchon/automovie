import { AutoMovieEngineText } from "@automovie/engine";
import type {
  IAutoMovieInteractionEvent,
  IAutoMovieMotionHumanPropFlight,
} from "@automovie/interface";

import { prepareFlights } from "../../human-performance-reading/human-prop-flight/prepareFlights";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IPropFlights } from "./IPropFlights";
import type { ITargetReaders } from "./ITargetReaders";
import { blasts as humanPerformanceHitsBlasts } from "./blasts";
import { flights as humanPerformanceHitsFlights } from "./flights";
import { melee as humanPerformanceHitsMelee } from "./melee";
import { prepareTargets } from "./prepareTargets";

/**
 * Every hit of the performance as it is placed now, in time order with ties
 * by event id: what the performance prepares once every action, stop and
 * flight is resolved (`IAutoMovieMotionHumanPerformanceState.hits`).
 *
 * Collects the participants reached by melee strikes, blasts and prop flights
 * before binding target readers so unreached performers bind nothing.
 *
 * Parameter self: The placed performance.
 * Returns: The hits.
 */
export function solve(
  self: IHumanPerformanceState,
): IAutoMovieInteractionEvent[] {
  const propFlights: readonly IPropFlights[] = self.props.map(
    ({ prop }): IPropFlights => ({
      prop,
      flown: prepareFlights(self, prop.subject)(),
    }),
  );
  const contacts: Set<string> = new Set<string>();
  for (const strike of self.strikes) contacts.add(strike.against);
  if (self.blasts.length !== 0)
    for (const { performer } of self.people) contacts.add(performer.subject);
  const regions: Set<string> = new Set<string>();
  for (const { flown } of propFlights)
    for (const flight of flown) {
      let contact: IAutoMovieMotionHumanPropFlight.IContact | undefined =
        flight.contact;
      for (let index: number = 0; contact !== undefined; ++index) {
        if (contact.struck.kind === "person")
          regions.add(contact.struck.subject);
        contact = flight.legs?.[index]?.contact;
      }
    }
  const targets: ITargetReaders = prepareTargets(self, { contacts, regions });
  return [
    ...humanPerformanceHitsMelee(self, targets),
    ...humanPerformanceHitsBlasts(self, targets),
    ...humanPerformanceHitsFlights(self, targets, propFlights),
  ].sort(
    (a: IAutoMovieInteractionEvent, b: IAutoMovieInteractionEvent): number =>
      a.time - b.time || AutoMovieEngineText.compareCodeUnits(a.id, b.id),
  );
}
