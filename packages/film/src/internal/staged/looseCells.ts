import type { IAutoMovieRigLoose } from "@automovie/interface";

/**
 * How the points of a loose part are joined where nothing cut it, and how far its surface
 * lies from them, metres.
 *
 * @returns Null for joints that swing, which have no points of their own.
 */
export function looseCells(
  loose: IAutoMovieRigLoose,
): { readonly corners: 2 | 3 | 4; readonly cells: Uint32Array; readonly radius: number } | null {
  if (loose.type === "joints") return null;
  if (loose.type === "sheet")
    return { corners: 3, cells: loose.triangles, radius: loose.thickness / 2 };
  if (loose.type === "volume")
    return { corners: 4, cells: loose.tetrahedra, radius: 0 };
  const count: number = loose.rest.length / 3;
  return {
    corners: 2,
    cells: Uint32Array.from({ length: 2 * (loose.closed ? count : count - 1) }, (
      _,
      i,
    ): number =>
      ((i >> 1) + (i & 1)) % count),
    radius: loose.radius,
  };
}
