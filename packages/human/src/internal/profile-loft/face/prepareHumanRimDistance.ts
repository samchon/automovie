import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { isSimpleHumanOutline } from "./isSimpleHumanOutline";

interface IChord {
  readonly x: number;
  readonly y: number;
  readonly end: number;
  readonly dx: number;
  readonly dy: number;
  readonly square: number;
}

/**
 * Distance to the projected aperture of a supplied lid or lip.
 * Custom profiles can be concave. Walk the closed boundary once for
 * parity and closest point, retaining the first chord on a tie.
 *
 * @param ring Ordered outline in the drawing plane, in millimetres.
 * @returns Zero in the opening, otherwise millimetres or the fraction
 *   of the directional breadth from the nearest point on the rim.
 */
export function prepareHumanRimDistance(
  ring: readonly AutoMovieVector2Tuple[],
): (left: number, up: number, breadth?: (x: number, y: number) => number) => number {
  const chords: IChord[] = ring.map(([x, y], i): IChord => {
    const [to, end] = ring[(i + 1) % ring.length]!;
    const dx: number = to - x;
    const dy: number = end - y;
    const square: number = dx * dx + dy * dy;
    if (square > 0 && square < Infinity) return { x, y, end, dx, dy, square };
    throw new RangeError(`The projected rim has squared length ${square} mm² at chord ${i}. Expected a positive finite length.`);
  });
  if (!isSimpleHumanOutline(ring))
    throw new RangeError("The projected aperture crosses itself between the two corners.");
  return (left: number, up: number, breadth?: (x: number, y: number) => number): number => {
    let inside: boolean = false;
    let best: number = Infinity;
    let across: number = 0;
    let rise: number = 0;
    for (const { x, y, end, dx, dy, square } of chords) {
      const a: number = left - x;
      const b: number = up - y;
      if ((y > up) !== (end > up) && a < dx * (b / dy)) inside = !inside;
      const t: number = AutoMovieGeometryMath.clampUnitInterval((dx * a + dy * b) / square);
      const u: number = a - t * dx;
      const v: number = b - t * dy;
      const distance: number = u * u + v * v;
      if (distance < best) {
        across = u;
        rise = v;
        best = distance;
      }
    }
    if (inside || best === 0) return 0;
    return Math.sqrt(best) / (breadth ? breadth(across, rise) : 1);
  };
}
