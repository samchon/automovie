import type { IAutoMovieSubdivisionStencilTable } from "@automovie/interface";

// OpenSubdiv 86b1a462e50e far/stencilTable.h:633-658. A fit reads
// only the stencils touched by its tapes. Keep source and target in mm
// until publishing the final mesh in metres.
export function applyHumanCageTable(
  table: IAutoMovieSubdivisionStencilTable,
  controls: ArrayLike<number>,
  result: Float64Array,
  selected?: ReadonlySet<number>,
): void {
  function row(i: number): void {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let j = table.offsets[i]!; j < table.offsets[i + 1]!; ++j) {
      const index: number = 3 * table.indices[j]!;
      const weight: number = table.weights[j]!;
      x += weight * controls[index]!;
      y += weight * controls[index + 1]!;
      z += weight * controls[index + 2]!;
    }
    result[3 * i] = x;
    result[3 * i + 1] = y;
    result[3 * i + 2] = z;
  }
  if (selected) for (const id of selected) row(id);
  else for (let i = 0; i < table.refinedVertexCount; ++i) row(i);
}
