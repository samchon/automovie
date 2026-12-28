import type { IArchetypeObservation } from "./IArchetypeObservation";
import { listPublishedParts } from "./listPublishedParts";

/**
 * Ids under which a compiled model publishes one authored part.
 *
 * A part that is not convex is published as several convex cells, and the
 * products kept by part id name each of them.
 */
export function publishedParts(
  observation: Pick<IArchetypeObservation, "compiler" | "publication">,
  part: string,
): string[] {
  const ids: string[] = listPublishedParts(observation, part);
  if (ids.length === 0) throw new Error(`Missing part ${part}`);
  return ids;
}
