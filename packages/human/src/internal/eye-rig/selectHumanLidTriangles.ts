import type { IHumanLidRig } from "./IHumanLidRig";

/**
 * Gather both eyes' incident triangles in mesh order for this bind only.
 *
 * Each nonzero Dirichlet row needs the entire star of its free vertex.
 * In PMP 40d0f15a, src/pmp/algorithms/laplace.cpp, laplace_matrix adds
 * face-local entries only to their incident rows before clamping. The lid
 * operators use this first-order stencil. A triangle can affect a row
 * only when one of its corners is that row's vertex.
 * Each field still chooses its own free vertices.
 *
 * Without an aperture only the share extension reads triangles. Give it
 * the original stream directly.
 */
export function selectHumanLidTriangles(
  sides: readonly IHumanLidRig.ISide[],
  indices: readonly number[],
): readonly number[] {
  if (
    !indices.length ||
    !sides.some((side: IHumanLidRig.ISide): boolean => side.margins !== undefined)
  )
    return indices;
  const touched: ReadonlySet<number> = new Set(
    sides.flatMap(({ vertices }: IHumanLidRig.ISide): readonly number[] => vertices),
  );
  const triangles: number[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]!;
    const b: number = indices[i + 1]!;
    const c: number = indices[i + 2]!;
    if (touched.has(a) || touched.has(b) || touched.has(c))
      triangles.push(a, b, c);
  }
  return triangles;
}
