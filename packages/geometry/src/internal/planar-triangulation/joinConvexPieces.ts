import type { PlanarPoint } from "../planar-outline/PlanarPoint";
import { planarSide } from "../planar-outline/planarSide";
import { planarEdgeKey } from "./planarEdgeKey";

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
  for (let at: number = 0; at < triangles.length; at += 3)
    for (const k of [0, 1, 2]) {
      const [from, to, tip] = [0, 1, 2].map(
        (i): number => triangles[at + ((k + i) % 3)]!,
      ) as [number, number, number];
      sides.set(planarEdgeKey(from, to), { from, to, before: tip, after: tip });
    }
  for (const [key, { from, to, before, after }] of sides) {
    const back = sides.get(planarEdgeKey(to, from));
    if (
      back === undefined ||
      !turnsLeft(before, from, back.after) ||
      !turnsLeft(back.before, to, after)
    )
      continue;
    sides.get(planarEdgeKey(before, from))!.after = back.after;
    sides.get(planarEdgeKey(from, back.after))!.before = before;
    sides.get(planarEdgeKey(back.before, to))!.after = after;
    sides.get(planarEdgeKey(to, after))!.before = back.before;
    sides.delete(key);
    sides.delete(planarEdgeKey(to, from));
  }
  const pieces: number[][] = [];
  for (const { from, to } of sides.values()) {
    const piece: number[] = [];
    let [one, two]: [number, number] = [from, to];
    for (
      let side = sides.get(planarEdgeKey(one, two));
      side;
      side = sides.get(planarEdgeKey(one, two))
    ) {
      piece.push(one);
      sides.delete(planarEdgeKey(one, two));
      [one, two] = [two, side.after];
    }
    pieces.push(piece);
  }
  return pieces;

  function turnsLeft(a: number, b: number, c: number): boolean {
    return planarSide(points[a]!, points[b]!, points[c]!) > 0;
  }
}
