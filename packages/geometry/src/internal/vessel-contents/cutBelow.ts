import type { IVesselCut } from "./IVesselCut";

/**
 * Cut a closed surface at a plane and close what lies below with a lid.
 *
 * The lid is a fan about the middle of the cut. A cut of several separate or strongly bent outlines would
 * need more, which the inside of a vessel does not have.
 *
 * @param triangles Nine numbers each, outward, in metres.
 * @param normal Unit normal of the plane, up.
 * @param height Where the plane crosses its normal through the origin, metres.
 */
export function cutBelow(
  triangles: ArrayLike<number>,
  [nx, ny, nz]: readonly number[],
  height: number,
): IVesselCut {
  const walls: number[] = [];
  const edges: number[] = [];
  for (let at: number = 0; at < triangles.length; at += 9) {
    const kept: (readonly number[])[] = [];
    let [leave, enter]: [number, number] = [-1, -1];
    for (let corner: number = 0; corner < 3; ++corner) {
      const [p, q]: readonly (readonly number[])[] = [
        corner,
        (corner + 1) % 3,
      ].map((one) =>
        [0, 1, 2].map((axis) => triangles[at + 3 * one + axis]!),
      );
      const [from, to]: readonly number[] = [p!, q!].map(
        ([x, y, z]) => nx! * x! + ny! * y! + nz! * z! - height,
      );
      if (from! < 0) kept.push(p!);
      if (from! < 0 === to! < 0) continue;
      if (from! < 0) leave = kept.length;
      else enter = kept.length;
      const share: number = from! / (from! - to!);
      kept.push(p!.map((value, axis) => value + share * (q![axis]! - value)));
    }
    for (let k: number = 2; k < kept.length; ++k)
      walls.push(...kept[0]!, ...kept[k - 1]!, ...kept[k]!);
    // Seen from above, the lid lies to the left of the way from the entry to the exit.
    if (leave >= 0) edges.push(...kept[enter]!, ...kept[leave]!);
  }
  const middle: readonly number[] = [0, 1, 2].map(
    (axis) =>
      edges.reduce(
        (sum, value, at) => (at % 3 === axis ? sum + value : sum),
        0,
      ) /
      (edges.length / 3),
  );
  const lid: number[] = [];
  for (let at: number = 0; at < edges.length; at += 6)
    lid.push(...middle, ...edges.slice(at, at + 6));
  return { walls: Float64Array.from(walls), lid: Float64Array.from(lid) };
}
