import { AutoMovieGeometryGarment, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
  IAutoMovieHumanSkinInstance,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { figureBranchObstacles } from "../figure-rig/figureBranchObstacles";
import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { HUMAN_GARMENT_PAIRS } from "./HUMAN_GARMENT_PAIRS";
import { HUMAN_SKIN_PLANE } from "./HUMAN_SKIN_PLANE";
import { garmentWearerOwners } from "./garmentWearerOwners";
import { measureGarmentWearer } from "./measureGarmentWearer";
import { prepareHumanSkinContours } from "./prepareHumanSkinContours";
import { refuseGarmentWearer } from "./refuseGarmentWearer";
import { stateGarmentRings } from "./stateGarmentRings";

const { front: FRONT } = HUMAN_SKIN_PLANE;

export function garmentWearer(
  skin: IAutoMovieHumanPreparedSkin,
): AutoMovieHumanGarmentWearer.Result<AutoMovieHumanGarmentWearer.IBinding> {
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
  const owner = (vertex: number): string => skin.owners[skin.coordinates[3 *
    vertex]!]!;
  function joints(
    bones: readonly IAutoMovieResolvedBone[],
  ): IAutoMovieGarmentWearer["joints"] {
    return Object.fromEntries(bones.map((
      bone: IAutoMovieResolvedBone,
    ): [string,IAutoMovieVector3] =>
      [bone.bone,{ ...bone.worldPosition }]));
  }
  const { physicalVertices } = skin.bodyMesh;
  const physical = skin.model.rig?.rig.links.filter(({ solids }) => solids.some((
    { kind },
  ) => kind === "mesh")) ??
    [];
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
    orientation: Object.fromEntries(
      segments.map(({ bone }) => [bone, AutoMovieGeometryQuaternion.identity()]),
    ),
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
    accepts: (i: number): boolean => allowed[skin.coordinates[i * 3]!] === true,
  };
  // The physical topology belongs to the rig. Resolve the matching drawn
  // piece once so neither storage order nor a repeated name can select it.
  let obstacles: Pick<IAutoMovieGarmentWearer, "obstacles"> = {};
  if (physical.length) {
    const pieces: Map<string, IAutoMovieHumanPreparedSkinMouthPart | null> = new Map();
    for (const piece of skin.mouthMeshes)
      pieces.set(piece.name, pieces.has(piece.name) ? null : piece);
    const used: Set<string> = new Set();
    const errors: IAutoMovieGeometryError[] = [];
    for (const link of physical) for (const solid of link.solids) {
      if (solid.kind !== "mesh") continue;
      const id: string = solid.id;
      const piece = pieces.get(id);
      const triangles = piece?.mesh.indices;
      if (!piece || used.has(id) || piece.bone !== link.id ||
          piece.mesh.positions.length !== solid.positions.length ||
          triangles?.length !== solid.indices.length ||
          solid.indices.some((row, i) => row !== triangles[i])) {
        const reason: string = piece === undefined
          ? "missing drawing"
          : piece === null || used.has(id)
            ? "ambiguous drawing"
            : piece.bone !== link.id
              ? "different carrier"
              : "different vertex or triangle binding";
        errors.push(
          ...refuseGarmentWearer("mouthMeshes", id, `Invalid garment obstacle ${id}: ${reason}.`).errors,
        );
      }
      used.add(id);
    }
    if (errors.length) return { success: false, value: null, errors };
    obstacles =
      figureBranchObstacles(physical, (part) => pieces.get(part)!.mesh.positions);
  }
  // A pose has its own coordinates. Only a neutral tape or ring needs
  // the resting triangle ranges. Validate declared seams at admission.
  const rows: Uint32Array | null = AutoMovieGeometryGarment.garmentWearerRows(bare) ?? null;
  let cut: ReturnType<typeof prepareHumanSkinContours> | undefined;
  let rings: IAutoMovieGarmentWearer["rings"];
  const neutral: IAutoMovieGarmentWearer = {
    ...bare,
    ...obstacles,
    get rings(): NonNullable<IAutoMovieGarmentWearer["rings"]> {
      cut ??= prepareHumanSkinContours(bare, rows);
      rings ??= stateGarmentRings(bare, () => FRONT, owner, cut);
      return rings;
    },
  };
  return {success: true,value: {
    neutral,
    section: AutoMovieGeometryGarment.garmentWearerSection(neutral),
    measure() {
      cut ??= prepareHumanSkinContours(bare, rows);
      return measureGarmentWearer(neutral, cut);
    },
    pose(
      instance: IAutoMovieHumanSkinInstance,
      revision: number,
    ): AutoMovieHumanGarmentWearer.Result<IAutoMovieGarmentWearer> {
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
        orientation[bone] = AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(now.worldRotation, AutoMovieGeometryQuaternion.inverse(worldRotation)));
      }
      const moved: IAutoMovieGarmentWearer = {
        ...bare, positions: posed, joints: joints(bones), orientation,
        ...(physical.length && figureBranchObstacles(physical, (part) => instance.partPositions(part))),
      };
      const front = (bone: string, direction = FRONT): IAutoMovieVector3 => {
        const before = skin.restBones.find((one) => one.bone === bone);
        const now = bones.find((one) => one.bone === bone);
        return before && now
          ? AutoMovieGeometryQuaternion.rotateVector(
              AutoMovieGeometryQuaternion.normalize(AutoMovieGeometryQuaternion.multiply(now.worldRotation, AutoMovieGeometryQuaternion.inverse(before.worldRotation))),
              direction,
            )
          : direction;
      };
      // Projection reports strain only after placing the corresponding mesh.
      // Another consumer may already have posed an unrelated mouth part.
      const warnings: readonly IAutoMovieGeometryError[] = instance.missed().filter((
        { path },
      ) =>
        path === "$skin.body" || moved.obstacles?.some(({ id }) => path === `$skin.${id}`));
      return {
        success: true,
        value: { ...moved, rings: stateGarmentRings(moved, front, owner, undefined, landmarks) },
        ...(warnings.length && { warnings }),
      };
    },
  }};
}
