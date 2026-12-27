import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { nearestLoftTriangle } from "../loft-solid/nearestLoftTriangle";

/**
 * Find a place on a flat face that lies closer than a reach to the skin of a part, or null.
 *
 * A distance changes along a way by no more than the way, so the distance at the middle of a piece
 * clears the piece where it exceeds the reach by the radius of the piece. A piece that is neither
 * clear nor reached there is halved across its longest edge.
 *
 * @param corners Three corners of the face in the coordinates of the part.
 * @param fine Radius of a piece that is halved no more. A place that is missed lies closer than the reach by less than that.
 */
export function reachLoftFace(
  part: ILoftComposition.IPart, corners: readonly [Vector, Vector, Vector], reach: number, fine: number,
): { readonly at: Vector; readonly triangle: number; readonly distance: number } | null {
  const hit = new Float64Array(3);
  const pieces: (readonly [Vector, Vector, Vector])[] = [corners];
  // The search adds the rise of the skin over its triangles, which the reach holds already.
  const within = reach - part.solid.rise;
  while (pieces.length) {
    const [a, b, c] = pieces.pop()!;
    const at: Vector = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    const radius = Math.max(farOf(at, a), farOf(at, b), farOf(at, c));
    const triangle = nearestLoftTriangle(part, ...at, within + radius, hit);
    if (triangle < 0) continue;
    const distance = Math.sqrt(hit[0]!);
    if (distance < reach) return { at, triangle, distance };
    if (radius <= fine) continue;
    const [ab, bc, ca] = [farOf(a, b), farOf(b, c), farOf(c, a)];
    const [p, q, r] = ab >= bc && ab >= ca ? [a, b, c] : bc >= ca ? [b, c, a] : [c, a, b];
    const half: Vector = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    pieces.push([p, half, r], [half, q, r]);
  }
  return null;
}

type Vector = readonly [number, number, number];

const farOf = ([a, b, c]: Vector, [x, y, z]: Vector): number =>
  Math.sqrt((a - x) * (a - x) + (b - y) * (b - y) + (c - z) * (c - z));
