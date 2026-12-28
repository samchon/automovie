import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { closestPackedSegments } from "../segment-geometry/closestPackedSegments";
import { closestPointOnTriangle } from "../triangle-geometry/closestPointOnTriangle";

/**
 * Find the place on a flat face that lies closest to the triangles of a part, or null where none lies closer than a reach.
 *
 * Two triangles are closest at a corner of one of them or on an edge of each, or they cross on an edge
 * of one. So a pair is measured without dividing the face, and one descent of the part's hierarchy
 * passes by every box that lies farther from the face than the closest pair so far.
 *
 * @param corners Three corners of the face in the coordinates of the part.
 * @returns The place, the closest triangle and the distance between them.
 * @reference Ericson 2005, Real-Time Collision Detection, section 5.1.10: the closest points of two triangles
 */
export function reachLoftFace(
  { solid: { bounds, nodes, nodeSlabs, positions, triangles }, root }: Pick<ILoftComposition.IPart, "solid" | "root">,
  corners: readonly [Vector, Vector, Vector], reach: number,
): { readonly at: Vector; readonly triangle: number; readonly distance: number } | null {
  if (root === null) return null;
  const face: Float64Array = Float64Array.from(corners.flat());
  const low: number[] = [0, 1, 2].map((a) => Math.min(face[a]!, face[a + 3]!, face[a + 6]!));
  const high: number[] = [0, 1, 2].map((a) => Math.max(face[a]!, face[a + 3]!, face[a + 6]!));
  const normal: Vector = normalOf(face);
  const level: number = heightOf(normal, face, 0);
  let least: number = reach * reach;
  let triangle: number = -1;
  let at: Vector = corners[0];

  /** Square of a distance that nothing in a box falls below. */
  const bound = (node: number): number => {
    const k: number = 6 * node;
    let square: number = 0;
    let [middle, half]: [number, number] = [-level, 0];
    for (let a: number = 0; a < 3; ++a) {
      const [from, to]: [number, number] = [bounds[k + a]!, bounds[k + a + 3]!];
      const gap: number = Math.max(0, from - high[a]!, low[a]! - to);
      square += gap * gap;
      middle += normal[a]! * (from + to) / 2;
      half += Math.abs(normal[a]!) * (to - from) / 2;
    }
    // The box may lie beside the plane of the face, and the face beside the slab that holds the skin in the box.
    let off: number = Math.abs(middle) - half;
    if (nodeSlabs) {
      const s: number = 5 * node;
      const slab: Vector = [nodeSlabs[s]!, nodeSlabs[s + 1]!, nodeSlabs[s + 2]!];
      const [p, q, r] = [heightOf(slab, face, 0), heightOf(slab, face, 3), heightOf(slab, face, 6)];
      off = Math.max(off, nodeSlabs[s + 3]! - Math.max(p, q, r), Math.min(p, q, r) - nodeSlabs[s + 4]!);
    }
    return off > 0 ? Math.max(square, off * off) : square;
  };
  const skin = new Float64Array(9);
  const shares = new Float64Array(3);
  /** Take a place on the face if it is closer. */
  const take = (square: number, k: number, place: () => Vector): void => {
    if (!(square < least)) return;
    [least, triangle, at] = [square, k, place()];
  };
  /** The place on the face that has the shares of its corners. */
  const mixed = (): Vector => {
    const [a, b, c] = [shares[0]!, shares[1]!, shares[2]!];
    return [
      a * face[0]! + b * face[3]! + c * face[6]!, a * face[1]! + b * face[4]! + c * face[7]!, a * face[2]! + b * face[5]! + c * face[8]!,
    ];
  };
  const facing = ([x, y, z]: Vector, other: Float64Array): number => closestPointOnTriangle(
    x, y, z, other[0]!, other[1]!, other[2]!, other[3]!, other[4]!, other[5]!, other[6]!, other[7]!, other[8]!, shares,
  );
  const measure = (k: number): void => {
    for (let j: number = 0; j < 3; ++j)
      for (let a: number = 0; a < 3; ++a) skin[3 * j + a] = positions[3 * triangles[3 * k + j]! + a]!;
    const across: Vector = normalOf(skin);
    const base: number = heightOf(across, skin, 0);
    for (let i: number = 0; i < 9; i += 3) {
      const next: number = (i + 3) % 9;
      for (let j: number = 0; j < 9; j += 3) take(
        closestPackedSegments(face, i, next, skin, j, (j + 3) % 9, shares), k, () => between(face, i, next, shares[0]!),
      );
      const corner: Vector = between(face, i, i, 0);
      take(facing(corner, skin), k, () => corner);
      take(facing(between(skin, i, i, 0), face), k, mixed);
      // Where an edge goes through the plane of the other triangle it may go through that triangle.
      const [a, b] = [heightOf(across, face, i) - base, heightOf(across, face, next) - base];
      if (a * b < 0) {
        const through: Vector = between(face, i, next, a / (a - b));
        take(facing(through, skin), k, () => through);
      }
      const [c, d] = [heightOf(normal, skin, i) - level, heightOf(normal, skin, next) - level];
      if (c * d < 0) take(facing(between(skin, i, next, c / (c - d)), face), k, mixed);
    }
  };

  const stack: (readonly [node: number, square: number])[] = [[root, bound(root)]];
  while (stack.length) {
    const [node, square] = stack.pop()!;
    if (!(square < least)) continue;
    const [first, second] = [nodes[2 * node]!, nodes[2 * node + 1]!];
    if (second < 0) {
      for (let k: number = first; k < first - second; ++k) measure(k);
      continue;
    }
    const [one, two] = [bound(first), bound(second)];
    // The closer one last, so that it is looked at first.
    if (one < two) stack.push([second, two], [first, one]);
    else stack.push([first, one], [second, two]);
  }
  return triangle < 0 ? null : { at, triangle, distance: Math.sqrt(least) };
}

type Vector = readonly [number, number, number];

const heightOf = ([x, y, z]: Vector, from: Float64Array, i: number): number => x * from[i]! + y * from[i + 1]! + z * from[i + 2]!;

const between = (from: Float64Array, i: number, j: number, share: number): Vector => [
  from[i]! + share * (from[j]! - from[i]!),
  from[i + 1]! + share * (from[j + 1]! - from[i + 1]!),
  from[i + 2]! + share * (from[j + 2]! - from[i + 2]!),
];

/** Normal of a triangle with a length of one, or zero where it has no area. */
function normalOf(t: Float64Array): Vector {
  const [ux, uy, uz] = [t[3]! - t[0]!, t[4]! - t[1]!, t[5]! - t[2]!];
  const [vx, vy, vz] = [t[6]! - t[0]!, t[7]! - t[1]!, t[8]! - t[2]!];
  const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const size: number = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / size, y / size, z / size];
}
