import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieHingeResistance,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";

/** Read the load of a door's leaf and its carried hardware about the pin. */
export function readDoorHingeResistance(
  door: AutoMovieArchetype<
    AutoMovieArchetypeDoor.Affordance,
    AutoMovieArchetypeDoor.Dimension
  >,
): AutoMovieArchetype.IAdmission<IAutoMovieHingeResistance> {
  const hinge: IAutoMovieAffordance | undefined = door.affordances.find(
    (site) => site.id === "hinge" && site.kind === "hinge",
  );
  if (hinge === undefined)
    return {
      success: false,
      value: null,
      errors: [{
        domain: "archetype",
        kind: "affordance",
        severity: "error",
        archetype: "door",
        axis: "hinge",
        path: "$input.door.hinge",
        value: null,
        feasible: null,
        expected: "a rotating hinge on the door",
        reason: "The door has no hinge about which to measure inertia or resisting torque.",
        fix: "Use a hinged door to read hinge resistance.",
        location: { subject: door.id },
      }],
    };
  const moving: Set<string> = new Set(hinge.parts);
  for (const site of door.affordances) {
    if (site.rides === hinge.id)
      for (const id of site.parts ?? []) moving.add(id);
  }
  const parts: IAutoMovieModelPart[] = door.parts.filter(
    (part: IAutoMovieModelPart): boolean => moving.has(part.id),
  );
  const masses: Readonly<Record<string, number>> = door.masses;
  let mass: number = 0;
  for (const part of parts) {
    if (!Object.hasOwn(masses, part.id))
      return refuseArchetypeOperation({
        kind: "parameter",
        archetype: "door",
        axis: "mass",
        value: part.id,
        reason: `Moving part "${part.id}" has no declared mass.`,
        fix: "Build the door with a mass for every moving part.",
      });
    mass += masses[part.id]!;
  }
  const point: IAutoMovieVector3 = hinge.frame.translation;
  const axis: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    hinge.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const pull: IAutoMovieVector3 = door.affordance("pull").frame.translation;
  const arm: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.cross(
      AutoMovieCoreVector3.subtract(pull, point),
      axis,
    ),
  );
  return {
    success: true,
    value: {
      inertia: AutoMovieArchetypeMass.about(
        AutoMovieArchetypeMass.of(parts, mass, undefined, masses),
        point,
        axis,
      ),
      frictionTorque: door.dimensions.force! * arm,
    },
  };
}
