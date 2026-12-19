import type { IAutoMovieAffordance } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { refuseArchetypeAffordance } from "./refuseArchetypeAffordance";

/**
 * Locate a model contact or report its complete alternatives.
 */
export function archetypeAffordance(
  model: Pick<AutoMovieArchetype, "id" | "name" | "affordances">,
  id: string,
  archetype: string,
): AutoMovieArchetype.IAdmission<IAutoMovieAffordance> {
  const found: IAutoMovieAffordance | undefined = model.affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  if (found !== undefined) return { success: true, value: found };
  return refuseArchetypeAffordance(
    archetype,
    model.name ?? model.id,
    id,
    model.affordances.map((a) => a.id),
  );
}
