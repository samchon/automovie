import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFaceBound } from "./ILoftFaceBound";
import type { ILoftMesh } from "./ILoftMesh";
import { findMissedLoftPlaces } from "./findMissedLoftPlaces";
import { prepareLoftReach } from "./prepareLoftReach";
import { pruneLoftComposition } from "./pruneLoftComposition";

/**
 * Share of the tolerance down to which a face is divided. A face with a place that lies
 * nearer to the limit than that stays open. It stays well above the least step of `prepareLoftReach`.
 */
const FINEST: number = 1 / 8;

/**
 * Prove for each face of a mesh that all of it lies within a tolerance of the joined surface.
 *
 * `prepareLoftReach` proves how near the surface is to one place. Every other place of a
 * face is farther by no more than its way to the first. A face is divided into four until
 * these two lengths add up to the tolerance at most.
 *
 * A failed proof leaves the face open, so the answer errs only that way. The proof runs from
 * the faces to the surface. The other way `findMissedLoftPlaces` only looks at single
 * places, so a piece of the surface without a face can stay untold.
 *
 * The work grows with the square of the size of a face over the tolerance.
 *
 * @param symmetric The mesh and the tree are their own reflection across x = 0, so
 *   one of two reflected faces answers for both.
 */
export function boundLoftFaces(
  tree: ILoftComposition,
  { indices, positions, normals }: Pick<ILoftMesh, "indices" | "positions" | "normals">,
  symmetric: boolean,
  tolerance: number,
): ILoftFaceBound {
  const loftReach = prepareLoftReach(tree, tolerance);
  const { reach } = loftReach;
  let farthest: ILoftFaceBound["farthest"] = { distance: 0, at: null };

  /** Length within which the surface passes a place of a face, or infinity where none is proved. */
  const reachOf = (
    near: ILoftComposition | null, place: AutoMovieVector3Tuple, out: AutoMovieVector3Tuple,
  ): number => {
    const { distance, within } = reach(near, place, out);
    if (distance > farthest.distance || farthest.at === null) farthest = { distance, at: place };
    return within;
  };

  /** Whether all of a triangle lies within the tolerance. */
  const holds = (
    near: ILoftComposition | null, [a, b, c]: ITriangle, out: AutoMovieVector3Tuple,
    /** Longest way from the middle to a corner. */
    radius: number,
    /** What `reachOf` told at the middle, if it was asked already. */
    known?: number,
  ): boolean => {
    const within: number = known ?? reachOf(near, middleOf([a, b, c]), out);
    if (within > tolerance) return false;
    if (within + radius <= tolerance) return true;
    if (radius <= FINEST * tolerance) return false;
    const [ab, bc, ca]: ITriangle = [halfOf(a, b), halfOf(b, c), halfOf(c, a)];
    const half: number = radius / 2;
    // The middle part has the same middle as the whole.
    return holds(near, [ab, bc, ca], out, half, within) && holds(near, [a, ab, ca], out, half) &&
      holds(near, [ab, b, bc], out, half) && holds(near, [ca, bc, c], out, half);
  };

  const tupleOf = (values: Float64Array, id: number): AutoMovieVector3Tuple =>
    [values[3 * id]!, values[3 * id + 1]!, values[3 * id + 2]!];
  let count: number = 0;
  let at: ILoftFaceBound["open"]["at"] = null;
  for (let k: number = 0; k < indices.length; k += 3) {
    const ids: readonly [number, number, number] = [indices[k]!, indices[k + 1]!, indices[k + 2]!];
    const face: ITriangle = [tupleOf(positions, ids[0]), tupleOf(positions, ids[1]), tupleOf(positions, ids[2])];
    let answers: number = 1;
    if (symmetric) {
      const right: number = Math.max(face[0][0], face[1][0], face[2][0]);
      const left: number = -Math.min(face[0][0], face[1][0], face[2][0]);
      if (left > right) continue;
      // A face that reaches as far to both sides is asked on its own.
      if (right > left) answers = 2;
    }
    const middle: AutoMovieVector3Tuple = middleOf(face);
    const radius: number = Math.max(...face.map((corner) => AutoMovieGeometrySolidVector.distance(middle, corner)));
    const out: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sum(...ids.map((id) => tupleOf(normals, id))));
    if (out !== null) {
      const near: ILoftComposition | null =
        pruneLoftComposition(tree, ...middle, radius + tolerance, 2 * tolerance);
      if (holds(near, face, out, radius)) continue;
    }
    count += answers;
    at ??= face[0];
  }
  return {
    within: tolerance,
    open: { count, at },
    farthest,
    missed: findMissedLoftPlaces(tree, { indices, positions }, symmetric, tolerance, { loftReach }),
  };
}

type ITriangle = readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];

function halfOf(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.combine([[0.5, a], [0.5, b]]);
}

function middleOf([a, b, c]: ITriangle): AutoMovieVector3Tuple {
  return AutoMovieGeometrySolidVector.combine([[1 / 3, a], [1 / 3, b], [1 / 3, c]]);
}
