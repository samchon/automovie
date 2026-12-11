import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieHingeResistance,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../architecture/AutoMovieArchetypeDoor";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";

/** Read the load of a door's leaf and its carried hardware about the pin. */
export function readDoorHingeResistance(
  door: AutoMovieArchetype<
    AutoMovieArchetypeDoor.Affordance,
    AutoMovieArchetypeDoor.Dimension
  >,
): IAutoMovieHingeResistance {
  const hinge: IAutoMovieAffordance = door.affordance("hinge");
  const moving: Set<string> = new Set(hinge.parts);
  for (const site of door.affordances) {
    if (site.rides === hinge.id)
      for (const id of site.parts ?? []) moving.add(id);
  }
  const parts: IAutoMovieModelPart[] = door.parts.filter(
    (part: IAutoMovieModelPart): boolean => moving.has(part.id),
  );
  const masses: Readonly<Record<string, number>> = door.masses;
  const mass: number = parts.reduce(
    (total: number, part: IAutoMovieModelPart): number => total + masses[part.id]!,
    0,
  );
  const point: IAutoMovieVector3 = hinge.frame.translation;
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hinge.frame.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const pull: IAutoMovieVector3 = door.affordance("pull").frame.translation;
  const arm: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.cross(AutoMovieEngineVector3.subtract(pull, point), axis),
  );
  return {
    inertia: AutoMovieArchetypeMass.about(
      AutoMovieArchetypeMass.of(parts, mass, undefined, masses),
      point,
      axis,
    ),
    frictionTorque: door.dimensions.force! * arm,
  };
}
