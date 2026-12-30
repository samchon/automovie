import type { PlanarPoint } from "../planar-outline/PlanarPoint";
import { planarSide } from "../planar-outline/planarSide";
import { PLANAR_EDGE_STRIDE } from "./PLANAR_EDGE_STRIDE";

/**
 * Join triangles into convex pieces, by leaving out each inner edge at whose both ends the piece
 * stays convex.
 *
 * At most two inner edges stay for each corner of the region that is not convex. No piece gets a
 * corner in line with its neighbours, so each can be cut into triangles from any of its corners,
 * and two pieces that meet have the same corners along their border.
 *
 * @param points Vertices of the triangles.
 * @param triangles Counterclockwise corners, three for each triangle.
 * @returns The corners of each piece, counterclockwise.
 * @reference Hertel and Mehlhorn, "Fast triangulation of the plane with respect to simple
 *   polygons", Information and Control 64, 1985.
 */
export function joinConvexPieces(
  points: readonly PlanarPoint[],
  triangles: readonly number[],
): number[][] {
  /** The vertex before and after each directed edge in its piece. */
  const sides: Map<number, { from: number; to: number; before: number; after: number }> = new Map();
  for (let at: number = 0; at < triangles.length; at += 3) {
    const a: number = triangles[at]!;
    const b: number = triangles[at + 1]!;
    const c: number = triangles[at + 2]!;
    sides.set(a * PLANAR_EDGE_STRIDE + b, { from: a, to: b, before: c, after: c });
    sides.set(b * PLANAR_EDGE_STRIDE + c, { from: b, to: c, before: a, after: a });
    sides.set(c * PLANAR_EDGE_STRIDE + a, { from: c, to: a, before: b, after: b });
  }
  for (const [key, { from, to, before, after }] of sides) {
    const backKey: number = to * PLANAR_EDGE_STRIDE + from;
    const back = sides.get(backKey);
    if (
      back === undefined ||
      !turnsLeft(before, from, back.after) ||
      !turnsLeft(back.before, to, after)
    )
      continue;
    sides.get(before * PLANAR_EDGE_STRIDE + from)!.after = back.after;
    sides.get(from * PLANAR_EDGE_STRIDE + back.after)!.before = before;
    sides.get(back.before * PLANAR_EDGE_STRIDE + to)!.after = after;
    sides.get(to * PLANAR_EDGE_STRIDE + after)!.before = back.before;
    sides.delete(key);
    sides.delete(backKey);
  }
  const pieces: number[][] = [];
  for (const { from, to } of sides.values()) {
    const piece: number[] = [];
    let one: number = from;
    let two: number = to;
    for (
      let edgeKey: number = one * PLANAR_EDGE_STRIDE + two,
        side = sides.get(edgeKey);
      side !== undefined;
      edgeKey = one * PLANAR_EDGE_STRIDE + two, side = sides.get(edgeKey)
    ) {
      piece.push(one);
      sides.delete(edgeKey);
      one = two;
      two = side.after;
    }
    pieces.push(piece);
  }
  return pieces;

  function turnsLeft(a: number, b: number, c: number): boolean {
    return planarSide(points[a]!, points[b]!, points[c]!) > 0;
  }
}
