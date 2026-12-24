import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import { ArchetypeRegistry } from "../archetypes/ArchetypeRegistry";
import { PlaygroundConstraintRefusal } from "../playground/package/PlaygroundConstraintRefusal";
import type { IPlaygroundComposition } from "../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "./package/SceneArchetype";

/**
 * Resolve the trajectory expression paired with the live constructor. What is wrong with a
 * model that can still be drawn is told where the object is placed.
 *
 * @param object The placed object that states a trajectory.
 * @returns The expression that drives its model, the findings of a model that cannot be
 *   built, or the missing driver of one that can.
 */
export function sceneTrajectoryBuilder(
  object: IPlaygroundComposition.IObject,
): IAutoMovieResult<string, IAutoMovieError, null> {
  const built = PlaygroundConstraintRefusal.located(SceneArchetype.prepare(object), object.subject);
  const model: SceneArchetype.Model | null = built.value;
  if (model === null)
    return { success: false, value: null, errors: built.success ? [] : built.errors, warnings: built.warnings ?? [] };
  const expression: string | undefined = ArchetypeRegistry.findTrajectoryExpression(model);
  if (expression === undefined)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "trajectory.producer", object.producer,
      `"${object.producer}" does not supply a vehicle trajectory.`,
      "Use a stock model with a trajectory driver.",
    );
  return { success: true, value: expression, warnings: built.warnings ?? [] };
}
