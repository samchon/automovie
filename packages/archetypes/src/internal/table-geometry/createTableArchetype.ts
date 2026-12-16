import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTable } from "../../furniture/AutoMovieArchetypeTable";
import { buildTableArchetype } from "./buildTableArchetype";
import { selectTableTopFace } from "./selectTableTopFace";
import { tableSolidSources } from "./tableSolidSources";
import { drawTableArchetype } from "./drawTableArchetype";

/** Creates a table or counter with its physical top and contact frames. */
export function createTableArchetype(
  params: AutoMovieArchetypeTable.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTable.Affordance,
  AutoMovieArchetypeTable.Dimension
> {
  const result: ReturnType<typeof drawTableArchetype> = drawTableArchetype(params, seed);
  if (!result.success) return result;
  const top: ReturnType<typeof selectTableTopFace> = selectTableTopFace(
    result.value, tableSolidSources(result.value.kind),
  );
  return top.success
    ? { success: true, value: buildTableArchetype(result.value, top.value, params.id) }
    : top;
}
