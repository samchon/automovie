import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/**
 * Renumber the vertices that a skin's folds move after its vertices were
 * copied, dropped or both.
 *
 * A copy moves exactly as its source, or a seam between the two opens as soon
 * as the pose moves the skin.
 *
 * @param correctives The skin's folds, in the old numbers.
 * @param sources Old vertex of each new vertex.
 */
export function carryHumanSkinCorrectives(
  { moved, folds }: IAutoMovieMeshSkinCorrectives,
  sources: ArrayLike<number>,
): IAutoMovieMeshSkinCorrectives {
  const movable: ReadonlySet<number> = new Set(moved);
  const vertices: number[] = [];
  for (let v: number = 0; v < sources.length; ++v)
    if (movable.has(sources[v]!)) vertices.push(v);
  return { moved: Uint32Array.from(vertices), folds };
}
