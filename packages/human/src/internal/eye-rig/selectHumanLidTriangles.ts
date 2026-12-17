import type { IHumanLidRig } from "./IHumanLidRig";

/**
 * Gather both eyes' incident triangles in mesh order for this bind only.
 *
 * Each nonzero Dirichlet row needs the entire star of its free vertex.
 * In PMP 40d0f15a, src/pmp/algorithms/laplace.cpp, laplace_matrix adds
 * face-local entries only to their incident rows before clamping. The lid
 * operators use this first-order stencil. A triangle can affect a row
 * only when a corner belongs to that row's weld group. Keep original
 * corners for lining ownership and rest-space signed cotangents.
 * Each field still chooses its own free vertices and driven copies.
 *
 * Without an aperture only the share extension reads triangles. Give it
 * the original stream directly.
 */
export function selectHumanLidTriangles(
  sides: readonly IHumanLidRig.ISide[],
  indices: readonly number[],
  coincident: Int32Array,
): readonly number[] {
  if (
    !indices.length ||
    !sides.some((side: IHumanLidRig.ISide): boolean => side.margins !== undefined)
  )
    return indices;
  const touched: Uint8Array = new Uint8Array(coincident.length);
  for (const side of sides)
    for (const vertex of side.vertices) touched[coincident[vertex]!] = 1;
  const triangles: number[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (
      touched[coincident[a]!] ||
      touched[coincident[b]!] ||
      touched[coincident[c]!]
    )
      triangles.push(a, b, c);
  }
  return triangles;
}
