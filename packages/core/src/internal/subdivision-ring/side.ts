import { AutoMovieGeometrySubdivisionRingOperations } from "@automovie/geometry";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

const limitSubdivisionRingPoint = AutoMovieGeometrySubdivisionRingOperations.limitSubdivisionRingPoint;

/*
 * The faces from edge `lead` to edge `trail` of a crease ring as a boundary
 * ring of their own, which refines independently of the other side because the
 * crease rules read only the crease.
 */
export function side(
  ring: IAutoMovieSubdivisionRing,
  lead: number,
  trail: number,
): IAutoMovieSubdivisionRing {
  const edges: number[] = [];
  const diagonals: number[] = [];
  const sharpness: number[] = [];
  for (let i: number = lead; i <= trail; ++i) {
    edges.push(...limitSubdivisionRingPoint(ring.edges, i));
    sharpness.push(i === lead || i === trail ? 10 : 0);
    if (i < trail)
      diagonals.push(...limitSubdivisionRingPoint(ring.diagonals, i));
  }
  return { centre: ring.centre.slice(), edges, diagonals, sharpness };
}
