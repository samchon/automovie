import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/**
 * Renumber the vertices that a pose network moves after a skin's vertices were
 * copied, dropped or both.
 *
 * A copy moves exactly as its source, or a seam between the two opens as soon
 * as the pose moves the skin. Places on the network's template keep their
 * numbers.
 *
 * @param correctives The skin's network, in the old numbers.
 * @param sources Old vertex of each new vertex.
 */
export function carryHumanSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  sources: ArrayLike<number>,
): IAutoMovieMeshSkinCorrectives {
  const { moved, reflection }: IAutoMovieMeshSkinCorrectives = correctives;
  const rows: Map<number, number> = new Map();
  for (let row: number = 0; row < moved.length; ++row) rows.set(moved[row]!, row);
  const vertices: number[] = [];
  const from: number[] = [];
  for (let v: number = 0; v < sources.length; ++v) {
    const row: number | undefined = rows.get(sources[v]!);
    if (row === undefined) continue;
    vertices.push(v);
    from.push(row);
  }
  function gather(places: IAutoMovieMeshSkinCorrectives.IPlaces): IAutoMovieMeshSkinCorrectives.IPlaces {
    const corners: Uint16Array = new Uint16Array(3 * from.length);
    const shares: Float32Array = new Float32Array(3 * from.length);
    from.forEach((row: number, i: number): void => {
      for (let k: number = 0; k < 3; ++k) {
        corners[3 * i + k] = places.corners[3 * row + k]!;
        shares[3 * i + k] = places.shares[3 * row + k]!;
      }
    });
    return { corners, shares };
  }
  return {
    ...correctives,
    moved: Uint32Array.from(vertices),
    ...gather(correctives),
    ...(reflection === undefined ? {} : { reflection: gather(reflection) }),
  };
}
