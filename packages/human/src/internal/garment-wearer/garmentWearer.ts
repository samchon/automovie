import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { garmentWearerSection } from "./garmentWearerSection";
import { measureGarmentWearer } from "./measureGarmentWearer";
import { refuseGarmentWearer } from "./refuseGarmentWearer";

export function garmentWearer(
  skin: IAutoMovieHumanPreparedSkin,
): Wearer.Result<Wearer.IBinding> {
  const data: ReturnType<typeof readPreparedMeshBuffers> = readPreparedMeshBuffers(
    skin.bodyMesh,
  );
  const positions: ArrayLike<number> = data?.positions ??
    skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = data?.indices ??
    skin.bodyMesh.indices;
  if (
    !indices ||
    !indices.length ||
    indices.length % 3 ||
    positions.length !== skin.coordinates.length
  )
    return refuseGarmentWearer("bodyMesh", positions.length, "Expected an indexed skin with source coordinates.");
  // A wrist or digit can cross the waist plane without belonging to the torso.
  // Paired lofts carry an anatomical side instead of a reflected chart.
  // Keep the transition charts continuous across the seat and leg roots.
  const allowed: boolean[] = skin.owners.map((name: string): boolean =>
    /^(?:trunk|(?:band\.)?(?:leg|breast)|root\.arm)(?:\.mirror)?$/u.test(name) ||
    /^(?:leg|gluteal|breast)\.(?:left|right)$/u.test(name) ||
    /^blend\.(?:leg|gluteal|breast)\.(?:left|right)\.(?:trunk|leg\.(?:left|right))$/u.test(name));
  function joints(
    bones: readonly IAutoMovieResolvedBone[],
  ): IAutoMovieGarmentWearer["joints"] {
    return Object.fromEntries(bones.map((
      bone: IAutoMovieResolvedBone,
    ): [string,IAutoMovieVector3] =>
      [bone.bone,{ ...bone.worldPosition }]));
  }
  const { physicalVertices } = skin.bodyMesh;
  const landmarks: IAutoMovieGarmentWearer["joints"] = joints(skin.restBones);
  const { leftUpperLeg: left, rightUpperLeg: right } = landmarks;
  const hips = skin.restBones.find(({ bone }) => bone === "hips");
  const chest = skin.restBones.find(({ bone }) => bone === "upperChest") ??
    skin.restBones.find(({ bone }) => bone === "chest");
  // Native prepared skin is +X anterior and +Z anatomical right. An
  // imported reflection cannot be repaired by rotating a lateral line.
  if (!hips || !chest || !left || !right || !(left.z < right.z) ||
      ![left.x, left.y, left.z, right.x, right.y, right.z].every(Number.isFinite))
    return refuseGarmentWearer("restBones", { left, right }, "Missing or reflected native skin landmarks.");
  const neutral: IAutoMovieGarmentWearer = {
    positions,
    indices,
    joints: landmarks,
    orientation: { pelvis: Q.identity(), thorax: Q.identity() },
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
    accepts: (i: number): boolean => allowed[skin.coordinates[i * 3]!] === true,
  };
  return {success: true,value: {
    neutral,
    section: garmentWearerSection(neutral),
    measure: () => measureGarmentWearer(neutral),
    pose(
      instance: IAutoMovieHumanSkinInstance,
      revision: number,
    ): Wearer.Result<IAutoMovieGarmentWearer> {
      if (
        instance.disposed || instance.prepared !== skin || revision !== instance.poseRevision
      )
        return refuseGarmentWearer("poseRevision", revision, "Disposed, stale or unrelated pose.");
      const posed: Float64Array = instance.positions().slice();
      if (posed.length !== positions.length || !posed.every(Number.isFinite))
        return refuseGarmentWearer("positions", posed.length, "Invalid posed vertex field.");
      const bones: readonly IAutoMovieResolvedBone[] = instance.resolvedBones();
      const pelvis = bones.find(({ bone }) => bone === "hips");
      const thorax = bones.find(({ bone }) => bone === chest.bone);
      if (!pelvis || !thorax)
        return refuseGarmentWearer("poseRevision", revision, "Missing posed segment frames.");
      return {success: true,value: {...neutral,positions: posed,joints: joints(bones),orientation: {
        pelvis: Q.normalize(Q.multiply(pelvis.worldRotation, Q.inverse(hips.worldRotation))),
        thorax: Q.normalize(Q.multiply(thorax.worldRotation, Q.inverse(chest.worldRotation))),
      }}};
    },
  }};
}
