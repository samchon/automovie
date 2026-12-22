import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/**
 * Name every moved vertex's reflection.
 *
 * The donor's sides deform up to 14 mm apart in one symmetric pose. With both
 * rows the evaluator bends a symmetric skin alike on both sides. A pair moves
 * together: where the network leaves one of the two alone, that one has an
 * empty row.
 *
 * @param pairs Every vertex's reflection, as `pairHumanSkinSides` finds it.
 * @returns The correctives unchanged where a moved vertex has no reflection.
 */
export function reflectHumanBodyCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  pairs: Int32Array,
): IAutoMovieMeshSkinCorrectives {
  const { moved, places }: IAutoMovieMeshSkinCorrectives = correctives;
  const rows: Int32Array = new Int32Array(pairs.length).fill(-1);
  for (let row: number = 0; row < moved.length; ++row) {
    if (pairs[moved[row]!] === -1) return correctives;
    rows[moved[row]!] = row;
  }
  // Rows keep their order, so inserting empty ones only repeats starts.
  const kept: number[] = [];
  const starts: number[] = [];
  const row: Int32Array = new Int32Array(pairs.length);
  let start: number = 0;
  for (let v: number = 0; v < pairs.length; ++v) {
    if (rows[v] === -1 && (pairs[v] === -1 || rows[pairs[v]!] === -1)) continue;
    row[v] = kept.push(v) - 1;
    starts.push(start);
    if (rows[v] !== -1) start = places.starts[rows[v]! + 1]!;
  }
  starts.push(start);
  return {
    ...correctives,
    moved: Uint32Array.from(kept),
    places: { ...places, starts: Uint32Array.from(starts) },
    reflection: Uint32Array.from(kept, (v: number): number => row[pairs[v]!]!),
  };
}
