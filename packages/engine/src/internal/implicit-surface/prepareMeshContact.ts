import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareSkinJacobians } from "../skinning/prepareSkinJacobians";
import { prepareImplicitContact } from "./prepareImplicitContact";

/**
 * Prepare a skinned mesh's contact (`IAutoMovieMesh.contact`): per pose, the
 * crease projection of its posed positions, and each moved vertex's rest
 * displacement, the posed shift carried back by the inverse of skinning's
 * linear part there.
 *
 * Skinning is affine in the rest position for fixed weights, so skinning the
 * rest positions plus the displacement lands each moved vertex exactly on its
 * projection.
 *
 * @returns The reader of a pose's posed bones, in the rest bones' order, its
 *   skinned positions and its helper poses, giving the moved vertices in
 *   increasing order, their rest displacements and their posed shifts.
 */
export function prepareMeshContact(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
): (
  posed: readonly IAutoMovieResolvedBone[],
  positions: ArrayLike<number>,
  helperPoses?: readonly IAutoMovieHelperPose[],
) => { vertices: Int32Array; positions: Float64Array; shifts: Float64Array } {
  const contact: IAutoMovieMeshContact | undefined = mesh.contact;
  if (contact === undefined) throw new Error("Mesh contact needs a mesh with contact.");
  const carriers: number[] = contact.carriers.map((bone: AutoMovieHumanoidBone): number => {
    const index: number = rest.findIndex((b: IAutoMovieResolvedBone): boolean => b.bone === bone);
    if (index < 0) throw new Error(`Mesh contact's carrier ${bone} is not a rest bone.`);
    return index;
  });
  const project = prepareImplicitContact({
    regions: contact.regions,
    carriers,
    restBones: rest,
    restPositions: mesh.positions,
    vertexRegions: contact.vertexRegions,
    pairs: contact.pairs,
    clearance: contact.clearance,
  });
  const jacobians = prepareSkinJacobians(mesh, rest, helpers, jointAxes);
  let matrices: Float64Array = new Float64Array(0);

  return (posed, positions, helperPoses) => {
    const { vertices, shifts } = project(posed, positions);
    if (matrices.length < 9 * vertices.length) matrices = new Float64Array(9 * vertices.length);
    jacobians(posed, vertices, matrices, helperPoses);
    const displacements: Float64Array = new Float64Array(shifts.length);
    for (let at: number = 0; at < vertices.length; ++at)
      solve(matrices, 9 * at, shifts, 3 * at, displacements);
    return { vertices, positions: displacements, shifts };
  };
}

/** Solve the 3 x 3 system at `m[base]` for `b[at]` by Cramer's rule. */
function solve(
  m: Float64Array,
  base: number,
  b: Float64Array,
  at: number,
  out: Float64Array,
): void {
  const a00: number = m[base]!;
  const a01: number = m[base + 1]!;
  const a02: number = m[base + 2]!;
  const a10: number = m[base + 3]!;
  const a11: number = m[base + 4]!;
  const a12: number = m[base + 5]!;
  const a20: number = m[base + 6]!;
  const a21: number = m[base + 7]!;
  const a22: number = m[base + 8]!;
  const c00: number = a11 * a22 - a12 * a21;
  const c01: number = a12 * a20 - a10 * a22;
  const c02: number = a10 * a21 - a11 * a20;
  const determinant: number = a00 * c00 + a01 * c01 + a02 * c02;
  if (determinant === 0) throw new Error("Mesh contact met a singular skinning transform.");
  const x: number = b[at]!;
  const y: number = b[at + 1]!;
  const z: number = b[at + 2]!;
  out[at] = (c00 * x + (a02 * a21 - a01 * a22) * y + (a01 * a12 - a02 * a11) * z) / determinant;
  out[at + 1] = (c01 * x + (a00 * a22 - a02 * a20) * y + (a02 * a10 - a00 * a12) * z) / determinant;
  out[at + 2] = (c02 * x + (a01 * a20 - a00 * a21) * y + (a00 * a11 - a01 * a10) * z) / determinant;
}
