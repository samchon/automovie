import type { IArchetypeObservation } from "./IArchetypeObservation";

/**
 * Ids under which a compiled model publishes one authored part, none where no part has the name.
 *
 * A part of the model itself comes first. Without one, the name is that of a use inside of its
 * parts, and every part standing under that name counts.
 */
export function listPublishedParts(
  { compiler, publication }: Pick<IArchetypeObservation, "compiler" | "publication">,
  part: string,
): string[] {
  const features =
    compiler.model.product(publication, { type: "features" }).value ?? [];
  const own = features.filter(
    ({ source }) => source.path.length === 1 && source.path[0] === part,
  );
  const found =
    own.length > 0 ? own : features.filter(({ source }) => source.path.at(-1) === part);
  return [...new Set(found.map(({ partId }) => partId))].sort();
}
