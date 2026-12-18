import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieHingeResistance,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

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
  const inertia: AutoMovieArchetype.IAdmission<number> =
    door.jointMoment("hinge");
  if (!inertia.success) return inertia;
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
      inertia: inertia.value,
      frictionTorque: door.dimensions.force! * arm,
    },
  };
}
