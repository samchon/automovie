import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { add } from "./add";
import { limitSubdivisionRingPoint } from "./limitSubdivisionRingPoint";

/*
 * The crease cross tangent over the sector from edge `lead` to edge `trail`,
 * pointing into the sector: OpenSubdiv's average of the two crease edges for
 * one face, and Biermann, Levin and Zorin's mask for more.
 */
/**
 * @reference [OpenSubdiv](https://github.com/PixarAnimationStudios/OpenSubdiv): the
 * tangent across one face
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
  const r: number = (1 + cosBinary64(theta)) / sinBinary64(theta);
  const tangent: number[] = centre.map(
    (x: number, axis: number): number =>
      4 * r * (cosBinary64(theta) - 1) * x -
      r * (1 + 2 * cosBinary64(theta)) * (first[axis]! + last[axis]!),
  );
  for (let i: number = 0; i < faces; ++i) {
    const weight: number = sinBinary64(i * theta) + sinBinary64((i + 1) * theta);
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
          (x: number): number => 4 * sinBinary64(i * theta) * x,
        ),
      );
  }
  return tangent;
}
