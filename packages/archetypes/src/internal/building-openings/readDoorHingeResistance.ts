import type {
  IAutoMovieAffordance,
  IAutoMovieHingeResistance,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";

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
  return door.jointResistance("hinge", {
    force: door.dimensions.force!,
    at: "pull",
  });
}
