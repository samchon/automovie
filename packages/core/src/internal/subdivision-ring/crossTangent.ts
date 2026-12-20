import { AutoMovieGeometrySubdivisionRingOperations } from "@automovie/geometry";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { add } from "./add";

const limitSubdivisionRingPoint = AutoMovieGeometrySubdivisionRingOperations.limitSubdivisionRingPoint;

/*
 * The crease cross tangent over the sector from edge `lead` to edge `trail`,
 * pointing into the sector: OpenSubdiv's average of the two crease edges for
 * one face, and Biermann, Levin and Zorin's mask for more.
 */
export function crossTangent(
  ring: IAutoMovieSubdivisionRing,
  lead: number,
  trail: number,
): number[] {
  const faces: number = trail - lead;
  const centre: number[] = ring.centre;
  const first: number[] = limitSubdivisionRingPoint(ring.edges, lead);
  const last: number[] = limitSubdivisionRingPoint(ring.edges, trail);
  if (faces === 1)
    return centre.map(
      (x: number, axis: number): number => (first[axis]! + last[axis]!) / 2 - x,
    );
  const theta: number = Math.PI / faces;
  const r: number = (1 + Math.cos(theta)) / Math.sin(theta);
  const tangent: number[] = centre.map(
    (x: number, axis: number): number =>
      4 * r * (Math.cos(theta) - 1) * x -
      r * (1 + 2 * Math.cos(theta)) * (first[axis]! + last[axis]!),
  );
  for (let i: number = 0; i < faces; ++i) {
    const weight: number = Math.sin(i * theta) + Math.sin((i + 1) * theta);
    add(
      tangent,
      limitSubdivisionRingPoint(ring.diagonals, lead + i).map(
        (x: number): number => weight * x,
      ),
    );
    if (i > 0)
      add(
        tangent,
        limitSubdivisionRingPoint(ring.edges, lead + i).map(
          (x: number): number => 4 * Math.sin(i * theta) * x,
        ),
      );
  }
  return tangent;
}
