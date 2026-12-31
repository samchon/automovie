import type { IAutoMovieVector3 } from "@automovie/interface";

import { polynomialUnitRoots } from "../exact-polynomials/polynomialUnitRoots";
import { add, distance, dot, length, scale, subtract } from "../vectors/vector3";
import type { ILoftBoundaryEnd } from "./ILoftBoundaryEnd";

/**
 * Find where a ring comes nearest to a point.
 *
 * Each piece between two knots is one cubic. Its distance to the point is least at an end or where
 * the way to the point is square to the curve, which is a root of a polynomial of degree five. A
 * piece is solved only where the box of its controls comes nearer than the best place so far.
 *
 * @returns The phase, the distance in metres and the index of the knot at which the piece begins.
 */
export function prepareRingPlace(
  ring: Pick<ILoftBoundaryEnd, "marks" | "cubic">,
): (point: IAutoMovieVector3) => { readonly phase: number; readonly distance: number; readonly piece: number } {
  let pieces: readonly IPiece[] | undefined;
  return (point) => {
    pieces ??= ring.marks.map(({ phase }, i): IPiece => {
      const to: number = ring.marks[i + 1]?.phase ?? ring.marks[0]!.phase + 1;
      return { from: phase, to, controls: ring.cubic(phase, to) };
    });
    let best = { phase: 0, distance: Infinity, piece: 0 };
    for (const [piece, { from, to, controls }] of pieces.entries()) {
      if (distanceToBox(point, controls) >= best.distance) continue;
      const [p, q, r, s] = controls;
      // The curve from the point is a + b t + c t^2 + d t^3.
      const a: IAutoMovieVector3 = subtract(p, point);
      const b: IAutoMovieVector3 = scale(subtract(q, p), 3);
      const c: IAutoMovieVector3 = scale(subtract(subtract(r, q), subtract(q, p)), 3);
      const d: IAutoMovieVector3 = add(subtract(s, p), scale(subtract(q, r), 3));
      const consider = (share: number, gap: number): void => {
        if (gap < best.distance) best = { phase: from + share * (to - from), distance: gap, piece };
      };
      consider(0, length(a));
      consider(1, distance(s, point));
      for (const t of polynomialUnitRoots([
        dot(a, b),
        2 * dot(a, c) + dot(b, b),
        3 * (dot(a, d) + dot(b, c)),
        4 * dot(b, d) + 2 * dot(c, c),
        5 * dot(c, d),
        3 * dot(d, d),
      ]))
        consider(t, length(add(a, scale(add(b, scale(add(c, scale(d, t)), t)), t))));
    }
    return best;
  };
}

/** One cubic of the ring between two knots. */
interface IPiece {
  readonly from: number;
  readonly to: number;
  readonly controls: ReturnType<ILoftBoundaryEnd["cubic"]>;
}

/** The distance from a point to the box around the controls, which holds the whole curve. */
function distanceToBox(point: IAutoMovieVector3, controls: IPiece["controls"]): number {
  const apart = (axis: keyof IAutoMovieVector3): number => {
    const places: readonly number[] = controls.map((control) => control[axis]);
    return Math.max(0, Math.min(...places) - point[axis], point[axis] - Math.max(...places));
  };
  return length({ x: apart("x"), y: apart("y"), z: apart("z") });
}
