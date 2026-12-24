import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/**
 * Renumber the vertices that a pose network moves after a skin's vertices were
 * copied, dropped or both.
 *
 * A copy moves exactly as its source, or a seam between the two opens as soon
 * as the pose moves the skin. Places on the network's template keep their
 * numbers. The row of a dropped reflection stays after the moved vertices'.
 *
 * @param correctives The skin's network, in the old numbers.
 * @param sources Old vertex of each new vertex.
 */
export function carryHumanSkinCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  sources: ArrayLike<number>,
): IAutoMovieMeshSkinCorrectives {
  const { moved, places, reflection }: IAutoMovieMeshSkinCorrectives =
    correctives;
  const rows: Map<number, number> = new Map();
  for (let row: number = 0; row < moved.length; ++row)
    rows.set(moved[row]!, row);
  const vertices: number[] = [];
  const from: number[] = [];
  // The first new row of each old one.
  const carried: Map<number, number> = new Map();
  for (let v: number = 0; v < sources.length; ++v) {
    const row: number | undefined = rows.get(sources[v]!);
    if (row === undefined) continue;
    if (!carried.has(row)) carried.set(row, from.length);
    vertices.push(v);
    from.push(row);
  }
  const reflected: Uint32Array | undefined =
    reflection &&
    Uint32Array.from(vertices, (_: number, i: number): number => {
      const other: number = reflection[from[i]!]!;
      if (!carried.has(other)) carried.set(other, from.push(other) - 1);
      return carried.get(other)!;
    });
  const starts: Uint32Array = new Uint32Array(from.length + 1);
  from.forEach((row: number, i: number): void => {
    starts[i + 1] = starts[i]! + places.starts[row + 1]! - places.starts[row]!;
  });
  const columns: Uint32Array = new Uint32Array(starts[from.length]!);
  const values: Float32Array = new Float32Array(columns.length);
  from.forEach((row: number, i: number): void => {
    const [start, end] = [places.starts[row]!, places.starts[row + 1]!];
    columns.set(places.columns.subarray(start, end), starts[i]!);
    values.set(places.values.subarray(start, end), starts[i]!);
  });
  return {
    ...correctives,
    moved: Uint32Array.from(vertices),
    places: { starts, columns, values },
    ...(reflected === undefined ? {} : { reflection: reflected }),
  };
}
