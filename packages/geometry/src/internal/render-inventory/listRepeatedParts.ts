import type {
  IAutoMovieGeometry,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { digestPlainContent } from "../plain-content/digestPlainContent";

/**
 * Find the parts that are drawn from the buffers of an earlier one, such as the
 * links of a chain or the posts of a rail.
 *
 * They have the same geometry and the same material, whatever links carry them. A
 * mesh with a skin keeps buffers of its own, because its poses may write them.
 *
 * Only geometries of one kind, size and first vertex are compared, by their content.
 *
 * @returns For each part the index of the first one with its buffers, which is its
 *   own index where no earlier part has them.
 */
export function listRepeatedParts(
  { parts }: Pick<IAutoMovieModel, "parts">,
): Int32Array {
  const first: Int32Array = Int32Array.from(parts.keys());
  const alike: Map<string, number[]> = new Map();
  for (const [at, part] of parts.entries()) {
    const outline: string | null = outlineOf(part);
    if (outline === null) continue;
    const others: number[] | undefined = alike.get(outline);
    if (others === undefined) alike.set(outline, [at]);
    else others.push(at);
  }

  /** Copies of a part may hold one and the same geometry. */
  const digests: Map<IAutoMovieGeometry, string> = new Map();
  for (const group of alike.values()) {
    if (group.length === 1) continue;
    const seen: Map<string, number> = new Map();
    for (const at of group) {
      const { geometry }: IAutoMovieModelPart = parts[at]!;
      let digest: string | undefined = digests.get(geometry);
      if (digest === undefined) {
        digest = digestPlainContent(geometry);
        digests.set(geometry, digest);
      }
      const earlier: number | undefined = seen.get(digest);
      if (earlier === undefined) seen.set(digest, at);
      else first[at] = earlier;
    }
  }
  return first;
}

/** What is cheap to compare of a part, or null for one that shares nothing. */
function outlineOf({ geometry, material }: IAutoMovieModelPart): string | null {
  if (geometry.type !== "mesh")
    return JSON.stringify([material, geometry.type]);
  const { skin, positions, indices }: typeof geometry.mesh = geometry.mesh;
  return skin === null
    ? JSON.stringify([
        material,
        geometry.type,
        positions.length,
        indices?.length ?? null,
        ...positions.slice(0, 3),
      ])
    : null;
}
