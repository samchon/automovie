import type {
  AutoMovieExternalModelIngestProfile,
  AutoMovieHumanoidBone,
  IAutoMovieExternalModelInspection,
  IAutoMovieExternalMotionInspection,
  IAutoMovieExternalMotionNodeInspection,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "./IGltfStructure";
import type { IMotionParts } from "./IMotionParts";
import { MOTION_INTERPRETATION_PROFILE } from "./MOTION_INTERPRETATION_PROFILE";
import { readGltfContainer } from "./container/readGltfContainer";
import { isExternalModelProfile } from "./isExternalModelProfile";
import { object } from "./properties/object";
import { readGltfStructure } from "./readGltfStructure";
import { readMotionParts } from "./readMotionParts";
import type { IHumanoidSlot } from "./rig/IHumanoidSlot";
import { admitVrmHumanoid } from "./rig/admitVrmHumanoid";
import { gltfHumanoidBones } from "./rig/gltfHumanoidBones";
import { vrmHumanoidBones } from "./rig/vrmHumanoidBones";
import { readGltfSkins } from "./skin/readGltfSkins";

/**
 * Holds a glTF or GLB file to one intended use, chosen by the caller.
 *
 * `readGltfStructure` admits the file, and the profile then adds its own
 * requirements as `AutoMovieExternalModelIngestProfile` lists. The bytes tell the
 * container, so the path decides nothing. Skin findings are not reported here,
 * and a motion finding is refused.
 *
 * Under `vrm-humanoid-v1`, `VRMC_vrm` is read with VRM 1.0 bone names, so a
 * 1.0-beta file that still writes thumbs the VRM 0.x way is read as 1.0.
 *
 * @returns New facts that hold no reference to the input bytes.
 */
export function inspectExternalModelBytes(
  props: IAutoMovieExternalModelInspection.IProps,
): IAutoMovieExternalModelInspection {
  if (isExternalModelProfile(props.profile) === false)
    throw new Error(
      `Unsupported external-model ingest profile "${props.profile}".`,
    );
  const profile: AutoMovieExternalModelIngestProfile =
    props.profile as AutoMovieExternalModelIngestProfile;
  const structure: IGltfStructure = readGltfStructure(
    readGltfContainer(props.bytes),
    props.resolveResource,
  );
  const {
    document,
    nodes,
    meshes,
    skins,
    animations,
    parentByIndex,
    extensions,
  }: IGltfStructure = structure;
  if (profile === "gltf-motion-v1" && animations.length === 0)
    throw new Error(
      'Profile "gltf-motion-v1" requires at least one animation.',
    );
  if (profile !== "gltf-motion-v1" && meshes.length === 0)
    throw new Error("External model has no mesh to render or review.");
  const motion: IAutoMovieExternalMotionInspection | undefined =
    profile === "gltf-motion-v1" ? readMotion(props, structure) : undefined;
  const claims: Map<AutoMovieHumanoidBone, number[]> =
    profile === "gltf-humanoid-v1"
      ? gltfHumanoidBones(nodes, skins, parentByIndex)
      : new Map();
  const humanoidMapping: IHumanoidSlot[] =
    profile === "vrm-humanoid-v1"
      ? vrmHumanoidBones(document, nodes)
      : [...claims].map(
          ([bone, [node]]: [
            AutoMovieHumanoidBone,
            number[],
          ]): IHumanoidSlot => ({ bone, node: node! }),
        );
  if (
    profile === "gltf-humanoid-v1" &&
    (skins.length === 0 ||
      humanoidMapping.some(
        (slot: IHumanoidSlot): boolean => slot.bone === "hips",
      ) === false)
  )
    throw new Error(
      'Profile "gltf-humanoid-v1" requires a skin and a normalized hips/pelvis joint.',
    );
  const weightedNodes: Set<number> =
    profile === "gltf-static-v1" || profile === "gltf-motion-v1"
      ? new Set<number>()
      : readWeightedNodes(structure);
  const vrm: boolean = extensions.some(
    (name: string): boolean => name === "VRM" || name === "VRMC_vrm",
  );
  if (
    profile === "vrm-humanoid-v1" &&
    (structure.format === "gltf" ||
      vrm === false ||
      skins.length === 0 ||
      humanoidMapping.some(
        (slot: IHumanoidSlot): boolean => slot.bone === "hips",
      ) === false)
  )
    throw new Error(
      'Profile "vrm-humanoid-v1" requires a GLB/VRM container with VRM or VRMC_vrm metadata.',
    );
  if (profile === "vrm-humanoid-v1")
    admitVrmHumanoid(humanoidMapping, parentByIndex, "VRM humanoid");
  const conflicts: IAutoMovieExternalModelInspection.IConflict[] = [...claims]
    .filter(
      ([, claimants]: [AutoMovieHumanoidBone, number[]]): boolean =>
        claimants.length > 1,
    )
    .map(
      ([bone, claimants]: [
        AutoMovieHumanoidBone,
        number[],
      ]): IAutoMovieExternalModelInspection.IConflict => ({
        bone,
        nodes: claimants,
      }),
    );
  const mapped: Set<number> = new Set<number>(
    humanoidMapping.map((slot: IHumanoidSlot): number => slot.node),
  );
  const unmapped: number[] = [...weightedNodes]
    .filter((node: number): boolean => mapped.has(node) === false)
    .sort((left: number, right: number): number => left - right);

  return {
    profile,
    format: vrm ? "vrm" : structure.format,
    version: "2.0",
    counts: {
      nodes: nodes.length,
      meshes: meshes.length,
      skins: skins.length,
      animations: animations.length,
    },
    extensions,
    resources: structure.resources,
    humanoidBones: humanoidMapping.map(
      (
        slot: IHumanoidSlot,
      ): IAutoMovieExternalModelInspection["humanoidBones"][number] => ({
        ...slot,
        weighted: weightedNodes.has(slot.node),
      }),
    ),
    ...(conflicts.length === 0 ? {} : { humanoidConflicts: conflicts }),
    ...(unmapped.length === 0 ? {} : { unmappedJoints: unmapped }),
    ...(motion === undefined ? {} : { motion }),
  };
}

function readMotion(
  props: IAutoMovieExternalModelInspection.IProps,
  structure: IGltfStructure,
): IAutoMovieExternalMotionInspection {
  const { nodes, takes }: IMotionParts = readMotionParts(structure);
  return {
    path: props.path,
    byteLength: props.bytes.byteLength,
    interpretation: MOTION_INTERPRETATION_PROFILE,
    nodes,
    nodeIds: nodes.map(
      ({ id }: IAutoMovieExternalMotionNodeInspection): string => id,
    ),
    takes,
  };
}

/** The joints of every skin that move a vertex. */
function readWeightedNodes(structure: IGltfStructure): Set<number> {
  if (
    structure.nodes.every(
      (value: unknown, index: number): boolean =>
        object(value, `nodes[${index}]`).skin === undefined,
    )
  )
    throw new Error(
      "Humanoid profiles require at least one mesh node with a complete skin binding.",
    );
  return new Set<number>(
    readGltfSkins(structure, []).flatMap(
      ({ weighted }: IAutoMovieGltfInspection.ISkin): number[] => weighted,
    ),
  );
}
