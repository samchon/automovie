import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { EquineLineHeld } from "./EquineLineHeld";

/**
 * Lay the lead to a held point.
 * @param ride The equid's ride, its lead already on the model; lay the line
 * after any layer that moves the head's contacts.
 * @param lead The lead's held-run contact.
 * @param held Where the held run is at each film second.
 * @param length The line's whole length, metres.
 * @returns The ride with the line laid.
 * @throws {AutoMovieArchetypeRefusal} At a sample whose held point is farther
 * from the halter than the line's length.
 */
export function layerEquineLine<Id extends string, D extends string>(
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  lead: Id,
  held: EquineLineHeld<Id, D>,
  length: number,
): AutoMovieArchetypeRide.IRide<Id, D> {
  if (length <= 0) throw new RangeError("A line has a positive length");
  function at(seconds: number): AutoMovieArchetypeRide.ISample<Id, D> {
    const base: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(seconds);
    const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(base.placement.rotation),
      AutoMovieEngineVector3.subtract(
        held(seconds, base),
        base.placement.translation,
      ),
    );
    const frames: IAutoMovieTransform[] = base.archetype.affordances.map(
      (contact: IAutoMovieAffordance): IAutoMovieTransform =>
        contact.id === lead
          ? {
              ...AutoMovieArchetypeFrame.copy(contact.frame),
              translation: point,
            }
          : AutoMovieArchetypeFrame.copy(contact.frame),
    );
    const archetype: AutoMovieArchetypeRide.ISample<Id, D>["archetype"] =
      base.archetype.reposed(base.archetype.parts, frames);
    const drawn: number = archetype.span(lead).length;
    if (drawn > length)
      throw new AutoMovieArchetypeRefusal({
        kind: "parameter",
        archetype: archetype.archetype,
        axis: "held",
        value: drawn,
        feasible: { kind: "range", minimum: 0, maximum: length, unit: "m" },
        reason: `the line would stretch to ${drawn} m at film second ${seconds}, beyond its ${length} m`,
        fix: "Bring the held point within the line's length of the halter.",
      });
    return { ...base, archetype };
  }
  return {
    plan: ride.plan,
    duration: ride.duration,
    instants: ride.instants,
    at,
    frame: (id: Id, seconds: number): IAutoMovieTransform => {
      const sample: AutoMovieArchetypeRide.ISample<Id, D> = at(seconds);
      return AutoMovieArchetypeFrame.compose(
        sample.placement,
        sample.archetype.affordance(id).frame,
      );
    },
  };
}
