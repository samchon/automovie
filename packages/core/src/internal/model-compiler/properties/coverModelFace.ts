import type { IAutoMovieVector3 } from "@automovie/interface";

import { TRANSFORM_TOLERANCE } from "../../shot-contract/TRANSFORM_TOLERANCE";

/** Keeps `x` across plus `z` across within `reach`, for half sizes `x`, `z`. */
interface IContact {
  readonly x: number;
  readonly z: number;
  readonly reach: number;
}

/**
 * The half sizes of the largest rectangle about the origin, along X and Z, that
 * stays on a convex face and off every wall.
 *
 * Follows Daniels, Milenkovic and Roth, "Finding the largest area axis-parallel
 * rectangle in a polygon" (Computational Geometry 7, 1997), as Choi, Lee and Ahn
 * restate it (arXiv 1910.08686, section 2.2): the largest rectangle is the
 * largest among those that a determining set of corner and side contacts fixes,
 * so each set is solved and the ones that stay inside are compared. About a
 * given middle two contacts fix both sizes, and one alone does at the middle of
 * the edge between the axes.
 *
 * @param face The face's corners, counter-clockwise on the XZ plane.
 * @param walls Each wall's outline seen from above, likewise.
 * @throws {Error} If the origin is off the face or under a wall.
 */
export function coverModelFace(
  face: readonly IAutoMovieVector3[],
  walls: readonly (readonly IAutoMovieVector3[])[],
): { x: number; z: number } {
  const bounds: IContact[] = [];
  for (const edge of readEdges(face)) {
    if (!(edge.reach > 0)) throw new Error("the site is not inside the face");
    bounds.push(edge);
  }
  /** The contacts of each wall, of which the rectangle keeps to any one. */
  const sides: IContact[][] = walls.map((wall) => {
    const apart: IContact[] = readEdges(wall)
      .map(({ x, z, reach }: IContact): IContact => ({ x, z, reach: -reach }))
      .concat(readSides(wall))
      .filter(({ reach }: IContact): boolean => reach > 0);
    if (apart.length === 0) throw new Error("a wall covers the site");
    return apart;
  });

  const contacts: IContact[] = [...bounds, ...sides.flat()];
  let best: { x: number; z: number } | null = null;
  contacts.forEach((a: IContact, i: number): void => {
    consider(a.reach / (2 * a.x), a.reach / (2 * a.z));
    for (const b of contacts.slice(i + 1)) {
      const turn: number = a.x * b.z - a.z * b.x;
      consider(
        (a.reach * b.z - b.reach * a.z) / turn,
        (b.reach * a.x - a.reach * b.x) / turn,
      );
    }
  });
  if (best === null) throw new Error("no rectangle fits on the face");
  return best;

  function consider(x: number, z: number): void {
    if (!(x > 0 && z > 0 && x < Infinity && z < Infinity)) return;
    if (best !== null && x * z <= best.x * best.z) return;
    const holds = (contact: IContact): boolean =>
      contact.x * x + contact.z * z <= contact.reach + TRANSFORM_TOLERANCE;
    if (
      bounds.every(holds) &&
      sides.every((wall: IContact[]): boolean => wall.some(holds))
    )
      best = { x, z };
  }
}

/** The lines along an outline's edges, with their distance from the origin. */
function readEdges(outline: readonly IAutoMovieVector3[]): IContact[] {
  return outline.map((from: IAutoMovieVector3, i: number): IContact => {
    const to: IAutoMovieVector3 = outline[(i + 1) % outline.length]!;
    const length: number = Math.hypot(to.x - from.x, to.z - from.z);
    const x: number = (to.z - from.z) / length;
    const z: number = (from.x - to.x) / length;
    return {
      x: Math.abs(x),
      z: Math.abs(z),
      reach: x * from.x + z * from.z,
    };
  });
}

/** The rectangle's own sides, against an outline's nearest corner. */
function readSides(outline: readonly IAutoMovieVector3[]): IContact[] {
  const xs: number[] = outline.map(({ x }) => x);
  const zs: number[] = outline.map(({ z }) => z);
  return [
    { x: 1, z: 0, reach: Math.max(Math.min(...xs), -Math.max(...xs)) },
    { x: 0, z: 1, reach: Math.max(Math.min(...zs), -Math.max(...zs)) },
  ];
}
