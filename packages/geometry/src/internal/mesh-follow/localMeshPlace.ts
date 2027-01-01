import type { IMeshPlace } from "./IMeshPlace";
import type { IMeshSheet } from "./IMeshSheet";
import { prepareMeshDistance } from "./prepareMeshDistance";

/** Compare each encountered face once, expanding only the winner of each ring. */
export function localMeshPlace(
  { indices, starts, faces }: Pick<IMeshSheet, "indices" | "starts" | "faces">,
  positions: ArrayLike<number>,
  from: number,
  point: readonly [number, number, number],
  marks: Uint32Array,
  stamp: number,
  offsets?: Float64Array,
): IMeshPlace {
  const query = prepareMeshDistance(indices, positions, ...point);
  let best = query.measure(from);
  const { weights } = query;
  const shares: [number, number, number] = [weights[0]!, weights[1]!, weights[2]!];
  marks[from] = stamp;
  for (;;) {
    const last = best.face;
    for (let corner = 0; corner < 3; ++corner) {
      const row = indices[3 * last + corner]!;
      for (let i = starts[row]!; i < starts[row + 1]!; ++i) {
        const face = faces[i]!;
        if (marks[face] === stamp) continue;
        marks[face] = stamp;
        const next = query.measure(face);
        const order = query.compare(next, best, offsets);
        if (order > 0 || (order === 0 && face >= best.face)) continue;
        best = next;
        for (let j = 0; j < 3; ++j) shares[j] = weights[j]!;
      }
    }
    if (best.face === last)
      return { face: last, distance: best.distance, shares };
  }
}
