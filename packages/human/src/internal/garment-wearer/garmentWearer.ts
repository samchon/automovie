import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { figureBranchObstacles } from "../figure-rig/figureBranchObstacles";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { HUMAN_GARMENT_PAIRS } from "./HUMAN_GARMENT_PAIRS";
import { HUMAN_SKIN_PLANE } from "./HUMAN_SKIN_PLANE";
import { garmentWearerOwners } from "./garmentWearerOwners";
import { garmentWearerSection } from "./garmentWearerSection";
import { measureGarmentWearer } from "./measureGarmentWearer";
import { refuseGarmentWearer } from "./refuseGarmentWearer";
import { stateGarmentRings } from "./stateGarmentRings";

const { front: FRONT } = HUMAN_SKIN_PLANE;

export function garmentWearer(
  skin: IAutoMovieHumanPreparedSkin,
): Wearer.Result<Wearer.IBinding> {
  const positions: ArrayLike<number> = skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = skin.bodyMesh.indices;
  if (
    !indices ||
    !indices.length ||
    indices.length % 3 ||
    positions.length !== skin.coordinates.length
  )
    return refuseGarmentWearer("bodyMesh", positions.length, "Expected an indexed skin with source coordinates.");
  const allowed = garmentWearerOwners(skin.owners);
  function joints(
    bones: readonly IAutoMovieResolvedBone[],
  ): IAutoMovieGarmentWearer["joints"] {
    return Object.fromEntries(bones.map((
      bone: IAutoMovieResolvedBone,
    ): [string,IAutoMovieVector3] =>
      [bone.bone,{ ...bone.worldPosition }]));
  }
  const { physicalVertices } = skin.bodyMesh;
  const physical = skin.model.rig?.rig.links.filter((link) => link.solids.length) ?? [];
  const landmarks: IAutoMovieGarmentWearer["joints"] = joints(skin.restBones);
  const { leftUpperLeg: left, rightUpperLeg: right } = landmarks;
  // Tapes go round the trunk, so its joints carry their cuts.
  const segments = skin.restBones.filter(({ bone }) =>
    HUMAN_JOINT_TABLE.get(bone)?.region === "trunk");
  // Native prepared skin is +X anterior and +Z anatomical right. An
  // imported reflection cannot be repaired by rotating a lateral line.
  if (!segments.length || !left || !right || left.z >= right.z)
    return refuseGarmentWearer("restBones", { left, right }, "Missing or reflected native skin landmarks.");
  const bare: IAutoMovieGarmentWearer = {
    positions,
    indices,
    joints: landmarks,
    pairs: HUMAN_GARMENT_PAIRS,
    orientation: Object.fromEntries(segments.map(({ bone }) => [bone, Q.identity()])),
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
    accepts: (i: number): boolean => allowed[skin.coordinates[i * 3]!] === true,
  };
  const neutral: IAutoMovieGarmentWearer = {
    ...bare,
    ...(physical.length && figureBranchObstacles(physical,
      (part) => skin.mouthMeshes.find(({ name }) => name === part)!.mesh.positions)),
    rings: stateGarmentRings(bare, () => FRONT),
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
      if (posed.length !== positions.length)
        return refuseGarmentWearer("positions", posed.length, "Invalid posed vertex field.");
      const bones: readonly IAutoMovieResolvedBone[] = instance.resolvedBones();
      const orientation: Partial<Record<string, IAutoMovieQuaternion>> = {};
      for (const { bone, worldRotation } of segments) {
        const now = bones.find((one) => one.bone === bone);
        if (!now)
          return refuseGarmentWearer("poseRevision", revision, `The pose has no joint ${bone}.`);
        orientation[bone] = Q.normalize(Q.multiply(now.worldRotation, Q.inverse(worldRotation)));
      }
      const moved: IAutoMovieGarmentWearer = {
        ...bare, positions: posed, joints: joints(bones), orientation,
        ...(physical.length && figureBranchObstacles(physical, (part) => instance.partPositions(part))),
      };
      const front = (bone: string): IAutoMovieVector3 => {
        const before = skin.restBones.find((one) => one.bone === bone);
        const now = bones.find((one) => one.bone === bone);
        return before && now
          ? Q.rotateVector(
              Q.normalize(Q.multiply(now.worldRotation, Q.inverse(before.worldRotation))),
              FRONT,
            )
          : FRONT;
      };
      return { success: true, value: { ...moved, rings: stateGarmentRings(moved, front) } };
    },
  }};
}
