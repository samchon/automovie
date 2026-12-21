import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";

import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "./package/SceneArchetype";

/** Resolve the trajectory expression paired with the live constructor. */
export function sceneTrajectoryBuilder(object: IPlaygroundComposition.IObject): string {
  const model = SceneArchetype.prepare(object);
  const expression = model.success ? ArchetypeRegistry.findTrajectoryExpression(model.value) : undefined;
  if (expression === undefined) throw new Error(`"${object.producer}" does not supply a vehicle trajectory.`);
  return expression;
}
