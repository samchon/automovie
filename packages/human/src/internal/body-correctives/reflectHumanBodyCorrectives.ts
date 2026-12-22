import type { IAutoMovieMeshSkinCorrectives } from "@automovie/interface";

/**
 * Give every moved vertex the place of its reflection on the template.
 *
 * The donor's sides deform up to 14 mm apart in one symmetric pose. With both
 * places the evaluator bends a symmetric skin alike on both sides. A pair moves
 * together: where the network leaves one of the two alone, that one keeps
 * shares of zero.
 *
 * @param pairs Every vertex's reflection, as `pairHumanSkinSides` finds it.
 * @returns The correctives unchanged where a moved vertex has no reflection.
 */
export function reflectHumanBodyCorrectives(
  correctives: IAutoMovieMeshSkinCorrectives,
  pairs: Int32Array,
): IAutoMovieMeshSkinCorrectives {
  const { moved, corners, shares }: IAutoMovieMeshSkinCorrectives = correctives;
  const rows: Int32Array = new Int32Array(pairs.length).fill(-1);
  for (let row = 0; row < moved.length; ++row) {
    if (pairs[moved[row]!] === -1) return correctives;
    rows[moved[row]!] = row;
  }
  const kept: number[] = [];
  for (let v = 0; v < pairs.length; ++v)
    if (rows[v] !== -1 || (pairs[v] !== -1 && rows[pairs[v]!] !== -1)) kept.push(v);
  return {
    ...correctives,
    moved: Uint32Array.from(kept),
    ...gather((v) => v),
    reflection: gather((v) => pairs[v]!),
  };

  /** The places of the vertices that a map names for the kept ones. */
  function gather(of: (vertex: number) => number): { corners: Uint16Array; shares: Float32Array } {
    const places: Uint16Array = new Uint16Array(3 * kept.length);
    const portions: Float32Array = new Float32Array(3 * kept.length);
    kept.forEach((vertex, i) => {
      const v: number = of(vertex);
      const row: number = rows[v]!;
      // A place without shares still names a triangle of the template.
      const named: number = row === -1 ? rows[pairs[v]!]! : row;
      for (let k = 0; k < 3; ++k) {
        places[3 * i + k] = corners[3 * named + k]!;
        if (row !== -1) portions[3 * i + k] = shares[3 * row + k]!;
      }
    });
    return { corners: places, shares: portions };
  }
}
