import {
  AutoMovieGeometryCurveMath64Operations,
  AutoMovieGeometrySubdivisionRingOperations,
} from "@automovie/geometry";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { add } from "./add";

const sub = AutoMovieGeometryCurveMath64Operations.sub;
const limitSubdivisionRingCross = AutoMovieGeometrySubdivisionRingOperations.limitSubdivisionRingCross;
const limitSubdivisionRingPoint = AutoMovieGeometrySubdivisionRingOperations.limitSubdivisionRingPoint;

/*
 * The sum of `(E_i - C) x (E_{i+1} - C)` over the ring quads from edge `lead`
 * to edge `trail`, a vector on the outward side of that sector.
 */
export function winding(
  ring: IAutoMovieSubdivisionRing,
  lead: number,
  trail: number,
): number[] {
  const turn: number[] = [0, 0, 0];
  for (let i: number = lead; i < trail; ++i)
    add(
      turn,
      limitSubdivisionRingCross(
        sub(limitSubdivisionRingPoint(ring.edges, i), ring.centre),
        sub(limitSubdivisionRingPoint(ring.edges, i + 1), ring.centre),
      ),
    );
  return turn;
}
