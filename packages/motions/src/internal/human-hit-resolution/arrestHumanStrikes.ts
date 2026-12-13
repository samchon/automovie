import { AutoMovieEngineCompositionContact } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

import { CONTACT } from "../action-placement/human-segment-clock/CONTACT";
import { composeHumanPerson } from "../frame-composition/composeHumanPerson";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { IHumanSweptWeapon } from "./IHumanSweptWeapon";
import type { IStriking } from "./arrest-human-strikes/IStriking";
import { incomingVelocity } from "./arrest-human-strikes/incomingVelocity";
import { limbOf } from "./arrest-human-strikes/limbOf";
import { prepareBody } from "./arrest-human-strikes/prepareBody";
import { stopped } from "./arrest-human-strikes/stopped";
import { prepareSweepHumanWeapon } from "./prepareSweepHumanWeapon";

/**
 * Where each striking limb first meets another body, and its arrest there as
 * data: the limb holds the place its end met the contact at. Each search reads
 * the bodies as the stops found before it leave them, whose readers are
 * prepared where the stops change.
 * Parameter self: The performance, every action placed.
 * Returns: The contacts, in time order.
 */
export function arrestHumanStrikes(
  self: IHumanPerformanceState,
): IAutoMovieMotionHumanPerformanceState.IStrike[] {
  const strikes: readonly IStriking[] = self.people.flatMap(
    (person: IAutoMovieMotionHumanSegment.IPerson): IStriking[] =>
      person.segments.flatMap(
        (segment: IAutoMovieMotionHumanSegment): IStriking[] =>
          segment.motion.weapons.flatMap(
            (weapon: IAutoMovieMotionHumanPreparedWeapon): IStriking[] => {
              // Skip weapon windows trimmed away by a cut or late entry so
              // prepareResolveEvents never receives an inverted or empty span.
              const start: number = Math.max(
                segment.offset + weapon.start,
                segment.entryTime,
              );
              const end: number = Math.min(
                segment.offset + weapon.end,
                segment.end,
              );
              if (end <= start) return [];
              return [
                {
                  person,
                  segment,
                  weapon,
                  limb: limbOf(weapon.bone),
                  swept: prepareSweepHumanWeapon(self, person, segment, weapon),
                },
              ];
            },
          ),
      ),
  );
  if (strikes.length === 0) return [];
  const byWeapon: Map<string, IStriking> = new Map();
  for (const strike of strikes)
    if (!byWeapon.has(strike.swept.id)) byWeapon.set(strike.swept.id, strike);
  const events: readonly IAutoMovieResolveContactEvents.IEvent[] =
    AutoMovieEngineCompositionContact.prepareResolveEvents({
      weapons: strikes.map(
        (strike: IStriking): IHumanSweptWeapon => strike.swept,
      ),
      bodies: self.people.map(
        (
          person: IAutoMovieMotionHumanSegment.IPerson,
        ): IAutoMovieResolveContactEvents.IBody =>
          prepareBody(person, strikes, byWeapon),
      ),
      step: CONTACT,
    })(
      Math.min(...strikes.map((s: IStriking): number => s.swept.start)),
      Math.max(...strikes.map((s: IStriking): number => s.swept.end)),
    );
  const contacts: IAutoMovieMotionHumanPerformanceState.IStrike[] = events.map(
    (
      event: IAutoMovieResolveContactEvents.IEvent,
    ): IAutoMovieMotionHumanPerformanceState.IStrike => {
      const strike: IStriking = byWeapon.get(event.weapon)!;
      return {
        subject: strike.person.performer.subject,
        segment: strike.segment,
        weapon: strike.weapon,
        against: event.against,
        time: event.time,
        velocity: incomingVelocity(strike.swept, event.time),
      };
    },
  );
  for (const person of self.people) {
    if (!strikes.some((strike: IStriking): boolean => strike.person === person))
      continue;
    stopped(person, byWeapon, events).forEach(
      (segment: IAutoMovieMotionHumanSegment, i: number): void => {
        person.segments[i]!.stops = segment.stops;
        person.segments[i]!.motion = segment.motion;
      },
    );
    composeHumanPerson(person);
  }
  return contacts;
}
