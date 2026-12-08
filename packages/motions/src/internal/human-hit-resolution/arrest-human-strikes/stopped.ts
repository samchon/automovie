import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionWeaponContact,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

import { composeHumanSegment } from "../../part-composition/composeHumanSegment";
import { haltHumanMotion } from "../haltHumanMotion";
import type { IStriking } from "./IStriking";
import { goal } from "./goal";

/**
 * A person's actions with the stops of their weapons, each composed again where
 * a stop changes it. A stop's goal is read on the action as the stops before it
 * leave it.
 */
export function stopped(
  person: IAutoMovieMotionHumanSegment.IPerson,
  byWeapon: ReadonlyMap<string, IStriking>,
  stops: IAutoMovieResolveContactEvents.IStops,
): readonly IAutoMovieMotionHumanSegment[] {
  const contacts: Map<
    IAutoMovieMotionHumanSegment,
    IAutoMovieResolveContactEvents.IEvent[]
  > = new Map();
  let segments: readonly IAutoMovieMotionHumanSegment[] = person.segments;
  for (const event of stops) {
    const strike: IStriking = byWeapon.get(event.weapon)!;
    const { limb, weapon }: IStriking = strike;
    if (strike.person !== person) continue;
    let applicable: IAutoMovieResolveContactEvents.IEvent[] | undefined =
      contacts.get(strike.segment);
    if (applicable === undefined) {
      applicable = [];
      contacts.set(strike.segment, applicable);
    }
    applicable.push(event);
    // A stop reader can keep its prefix. Give it fresh records before the next
    // stop extends the prefix.
    const told: IAutoMovieMotionHumanPrepared | undefined =
      haltHumanMotion(
        strike.segment.motion,
        applicable.map(
          ({ weapon, against, time }): IAutoMovieMotionWeaponContact => ({
            weapon: byWeapon.get(weapon)!.weapon.id,
            against,
            time,
          }),
        ),
      );
    if (told === undefined && limb === undefined) continue;
    const previous: readonly IAutoMovieMotionHumanSegment[] = segments;
    segments = previous.map(
      (segment: IAutoMovieMotionHumanSegment): IAutoMovieMotionHumanSegment => {
        if (segment.index !== strike.segment.index) return segment;
        // An action that takes its stops itself shows its own dwell and
        // recoil; any other's limb holds its contact.
        if (told !== undefined) {
          const own: IAutoMovieMotionHumanSegment = {
            ...segment,
            motion: told,
          };
          return {
            ...own,
            composed: composeHumanSegment(
              { ...person, segments: previous },
              own,
            ),
          };
        }
        if (limb === undefined) return segment;
        const held: IAutoMovieMotionHumanSegment = {
          ...segment,
          stops: [
            ...segment.stops,
            {
              weapon: weapon.id,
              against: event.against,
              time: event.time,
              limb,
              goal: goal(person, previous, limb, event.time),
            },
          ],
        };
        return {
          ...held,
          composed: composeHumanSegment(
            { ...person, segments: previous },
            held,
          ),
        };
      },
    );
  }
  return segments;
}
