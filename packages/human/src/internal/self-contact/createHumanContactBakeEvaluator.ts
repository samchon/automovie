import {
  AutoMovieGeometryImplicitSkinning,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkinning,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshContact,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IHumanSkinPoser } from "../skin-rig/IHumanSkinPoser";
import { prepareHumanSkinPoser } from "../skin-rig/prepareHumanSkinPoser";
import type { IHumanContactBakeContext } from "./IHumanContactBakeContext";
import type { IHumanContactBakeJob } from "./IHumanContactBakeJob";
import type { IHumanContactSampleResult } from "./IHumanContactSampleResult";

const EMPTY_VERTICES: Int32Array = new Int32Array(0);
const EMPTY_SHIFTS: Float64Array = new Float64Array(0);

/**
 * Prepare a stateful contact-bake evaluator over one immutable bake
 * context, sharing one lazy `IRegionIndex` and one set of corrective offsets,
 * gating each sample with an exact rigid-carrier rotated AABB overlap test,
 * and instantiating each joint's projector only when a pair actually overlaps.
 */
export function createHumanContactBakeEvaluator(
  context: IHumanContactBakeContext,
): (jobIndex: number, angle: number) => IHumanContactSampleResult {
  const { rest, place }: IHumanSkinPoser = prepareHumanSkinPoser(context.rig);
  let contactIndex: AutoMovieGeometryImplicitSkinning.IRegionIndex | undefined;
  const carrierBones: Int32Array = Int32Array.from(
    context.carriers,
    (bone: string): number =>
      rest.findIndex((entry: IAutoMovieResolvedBone): boolean => entry.bone === bone),
  );
  const restInvRot: readonly (IAutoMovieQuaternion | undefined)[] = Array.from(
    carrierBones,
    (boneIndex: number): IAutoMovieQuaternion | undefined =>
      boneIndex < 0 ? undefined : AutoMovieGeometryQuaternion.inverse(rest[boneIndex]!.worldRotation),
  );
  const boxA: Float64Array = new Float64Array(6);
  const boxB: Float64Array = new Float64Array(6);
  const baseMesh: IAutoMovieMesh = {
    positions: context.positions as unknown as number[],
    normals: context.normals as unknown as number[] | null,
    indices: context.indices as unknown as number[] | null,
    uvs: null,
    skin: context.skin,
  };
  const baseContact: Omit<IAutoMovieMeshContact, "pairs"> = {
    regions: context.regions as IAutoMovieMeshContact["regions"],
    carriers: context.carriers as IAutoMovieMeshContact["carriers"],
    vertexRegions: context.vertexRegions as IAutoMovieMeshContact["vertexRegions"],
    clearance: context.clearance,
  };
  // Preparing the offsets reads the whole mesh, and every joint has the same.
  let offsets: ReturnType<typeof AutoMovieGeometrySkinning.prepareSkinOffsets> | undefined;
  const projectors: (
    | AutoMovieGeometryImplicitSkinning.IProjectMeshContact
    | undefined
  )[] = new Array<
    AutoMovieGeometryImplicitSkinning.IProjectMeshContact | undefined
  >(context.jobs.length).fill(undefined);

  function transformRegionBounds(
    region: number,
    posedBones: readonly IAutoMovieResolvedBone[],
    out: Float64Array,
  ): boolean {
    const boneIndex: number = carrierBones[region]!;
    if (boneIndex < 0) return false;
    const restBone: IAutoMovieResolvedBone = rest[boneIndex]!;
    const posedBone: IAutoMovieResolvedBone = posedBones[boneIndex]!;
    const q: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      posedBone.worldRotation,
      restInvRot[region]!,
    );
    const qx: number = q.x;
    const qy: number = q.y;
    const qz: number = q.z;
    const qw: number = q.w;
    const xx: number = qx * qx;
    const yy: number = qy * qy;
    const zz: number = qz * qz;
    const xy: number = qx * qy;
    const xz: number = qx * qz;
    const yz: number = qy * qz;
    const wx: number = qw * qx;
    const wy: number = qw * qy;
    const wz: number = qw * qz;
    const m0: number = 1 - 2 * (yy + zz);
    const m1: number = 2 * (xy - wz);
    const m2: number = 2 * (xz + wy);
    const m3: number = 2 * (xy + wz);
    const m4: number = 1 - 2 * (xx + zz);
    const m5: number = 2 * (yz - wx);
    const m6: number = 2 * (xz - wy);
    const m7: number = 2 * (yz + wx);
    const m8: number = 1 - 2 * (xx + yy);
    const rx: number = restBone.worldPosition.x;
    const ry: number = restBone.worldPosition.y;
    const rz: number = restBone.worldPosition.z;
    const sx: number = posedBone.worldPosition.x - (m0 * rx + m1 * ry + m2 * rz);
    const sy: number = posedBone.worldPosition.y - (m3 * rx + m4 * ry + m5 * rz);
    const sz: number = posedBone.worldPosition.z - (m6 * rx + m7 * ry + m8 * rz);
    const box: ArrayLike<number> = context.regions[region]!.bounds;
    const bx0: number = box[0]!;
    const by0: number = box[1]!;
    const bz0: number = box[2]!;
    const bx1: number = box[3]!;
    const by1: number = box[4]!;
    const bz1: number = box[5]!;
    const a00: number = m0 * bx0;
    const b00: number = m0 * bx1;
    const a01: number = m1 * by0;
    const b01: number = m1 * by1;
    const a02: number = m2 * bz0;
    const b02: number = m2 * bz1;
    out[0] = sx + (a00 < b00 ? a00 : b00) + (a01 < b01 ? a01 : b01) + (a02 < b02 ? a02 : b02);
    out[3] = sx + (a00 > b00 ? a00 : b00) + (a01 > b01 ? a01 : b01) + (a02 > b02 ? a02 : b02);
    const a10: number = m3 * bx0;
    const b10: number = m3 * bx1;
    const a11: number = m4 * by0;
    const b11: number = m4 * by1;
    const a12: number = m5 * bz0;
    const b12: number = m5 * bz1;
    out[1] = sy + (a10 < b10 ? a10 : b10) + (a11 < b11 ? a11 : b11) + (a12 < b12 ? a12 : b12);
    out[4] = sy + (a10 > b10 ? a10 : b10) + (a11 > b11 ? a11 : b11) + (a12 > b12 ? a12 : b12);
    const a20: number = m6 * bx0;
    const b20: number = m6 * bx1;
    const a21: number = m7 * by0;
    const b21: number = m7 * by1;
    const a22: number = m8 * bz0;
    const b22: number = m8 * bz1;
    out[2] = sz + (a20 < b20 ? a20 : b20) + (a21 < b21 ? a21 : b21) + (a22 < b22 ? a22 : b22);
    out[5] = sz + (a20 > b20 ? a20 : b20) + (a21 > b21 ? a21 : b21) + (a22 > b22 ? a22 : b22);
    return true;
  }

  function hasOverlappingPair(
    job: IHumanContactBakeJob,
    posedBones: readonly IAutoMovieResolvedBone[],
  ): boolean {
    for (let i: number = 0; i < job.pairs.length; ++i) {
      const [a, b]: readonly [number, number] = job.pairs[i]!;
      if (
        !transformRegionBounds(a, posedBones, boxA) ||
        !transformRegionBounds(b, posedBones, boxB)
      )
        return true;
      if (
        !(
          boxA[3]! < boxB[0]! ||
          boxB[3]! < boxA[0]! ||
          boxA[4]! < boxB[1]! ||
          boxB[4]! < boxA[1]! ||
          boxA[5]! < boxB[2]! ||
          boxB[5]! < boxA[2]!
        )
      )
        return true;
    }
    return false;
  }

  function projectorOf(
    jobIndex: number,
  ): AutoMovieGeometryImplicitSkinning.IProjectMeshContact {
    let projector:
      | AutoMovieGeometryImplicitSkinning.IProjectMeshContact
      | undefined = projectors[jobIndex];
    if (projector === undefined) {
      contactIndex ??= AutoMovieGeometryImplicitSkinning.prepareRegionIndex({
        regions: context.regions,
        restPositions: context.positions,
        vertexRegions: context.vertexRegions,
        indices: context.indices,
        restNormals: context.normals,
      });
      const job: IHumanContactBakeJob = context.jobs[jobIndex]!;
      projector = AutoMovieGeometryImplicitSkinning.prepareMeshContact(
        {
          ...baseMesh,
          contact: {
            ...baseContact,
            pairs: job.pairs as [number, number][],
          },
        },
        rest,
        // Baking poses are pure joint flexions with zero driven morph weights,
        // so pieces need no morph-target scatter.
        { index: contactIndex, skipTargets: true },
      ).instantiate();
      projectors[jobIndex] = projector;
    }
    return projector;
  }

  return (jobIndex: number, angle: number): IHumanContactSampleResult => {
    const job: IHumanContactBakeJob = context.jobs[jobIndex]!;
    const { bones } = place([
      { coordinate: { of: job.bone, axis: "flexion" }, value: angle },
    ]);
    // Skip projector/grid/surface preparation and full-body corrective offsets
    // whenever no rigid carrier AABB pair overlaps at this pose.
    if (!hasOverlappingPair(job, bones))
      return { vertices: EMPTY_VERTICES, shifts: EMPTY_SHIFTS };
    const project: AutoMovieGeometryImplicitSkinning.IProjectMeshContact =
      projectorOf(jobIndex);
    const corrected: Float64Array | undefined =
      context.skin.correctives === undefined
        ? undefined
        : (offsets ??= AutoMovieGeometrySkinning.prepareSkinOffsets(baseMesh, rest))(bones);
    const { vertices, positions } = project(
      bones,
      undefined,
      undefined,
      undefined,
      corrected,
    );
    return { vertices, shifts: positions };
  };
}
