import { sub } from "../curve/engineCurveMath64/sub";
import { limitSubdivisionRingCross } from "./limitSubdivisionRingCross";
import { limitSubdivisionRingPoint } from "./limitSubdivisionRingPoint";
import type { IAutoMovieSubdivisionRing } from "@automovie/interface";

import { add } from "./add";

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
