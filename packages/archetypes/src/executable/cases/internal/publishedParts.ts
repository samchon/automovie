import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { IArchetypeObservation } from "./IArchetypeObservation";

/**
 * Ids under which a compiled model publishes one authored part.
 *
 * A part that is not convex is published as several convex cells, and the
 * products kept by part id name each of them.
 */
export function publishedParts(
  { compiler, publication }: Pick<IArchetypeObservation, "compiler" | "publication">,
  part: string,
): string[] {
  const ids = requireArchetypeFixture(
    compiler.model.product(publication, { type: "features" }),
  )
    .filter(({ source }) => source.path.length === 1 && source.path[0] === part)
    .map(({ partId }) => partId);
  if (ids.length === 0) throw new Error(`Missing part ${part}`);
  return [...new Set(ids)].sort();
}
