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
import { findProfileLacks } from "./findProfileLacks";
import { isExternalModelProfile } from "./isExternalModelProfile";
import { readGltfStructure } from "./readGltfStructure";
import { readMotionParts } from "./readMotionParts";
import type { IHumanoidSlot } from "./rig/IHumanoidSlot";
import { gltfHumanoidBones } from "./rig/gltfHumanoidBones";
import { readVrmHumanoid } from "./rig/readVrmHumanoid";
import { readGltfSkins } from "./skin/readGltfSkins";

/**
 * Reads a glTF or GLB file for one intended use, chosen by the caller.
 *
 * `readGltfStructure` reads the file, and the profile then adds what its use needs,
 * as `AutoMovieExternalModelIngestProfile` lists. What the file lacks for the use is
 * a finding beside the facts. The bytes tell the container, so the path decides
 * nothing.
 *
 * Under `gltf-motion-v1` a VRM 0.x model keeps the facing of its file, because the
 * clips play on the file's own nodes. Under `vrm-humanoid-v1`, `VRMC_vrm` is read
 * with VRM 1.0 bone names, so a 1.0-beta file that still writes thumbs the VRM 0.x
 * way is read as 1.0.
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
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  const structure: IGltfStructure = readGltfStructure(
    readGltfContainer(props.bytes, findings),
    findings,
    props.resolveResource,
  );
  const {
    nodes,
    meshes,
    skins,
    animations,
    parentByIndex,
    extensions,
  }: IGltfStructure = structure;
  const motion: IAutoMovieExternalMotionInspection | undefined =
    profile === "gltf-motion-v1"
      ? readMotion(props, structure, findings)
      : undefined;
  const claims: Map<AutoMovieHumanoidBone, number[]> =
    profile === "gltf-humanoid-v1"
      ? gltfHumanoidBones(nodes, skins, parentByIndex)
      : new Map();
  const humanoidMapping: IHumanoidSlot[] =
    profile === "vrm-humanoid-v1"
      ? (readVrmHumanoid(structure, findings) ?? [])
      : [...claims].map(
          ([bone, [node]]: [
            AutoMovieHumanoidBone,
            number[],
          ]): IHumanoidSlot => ({ bone, node: node! }),
        );
  findings.push(
    ...findProfileLacks(
      profile,
      structure,
      claims.has("hips"),
    ),
  );
  const weightedNodes: Set<number> =
    profile === "gltf-static-v1" || profile === "gltf-motion-v1"
      ? new Set<number>()
      : new Set<number>(
          readGltfSkins(structure, findings).flatMap(
            ({ weighted }: IAutoMovieGltfInspection.ISkin): number[] => weighted,
          ),
        );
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
    format: extensions.some(
      (name: string): boolean => name === "VRM" || name === "VRMC_vrm",
    )
      ? "vrm"
      : structure.format,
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
    ...(findings.length === 0 ? {} : { findings }),
  };
}

function readMotion(
  props: IAutoMovieExternalModelInspection.IProps,
  structure: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieExternalMotionInspection {
  const { nodes, takes }: IMotionParts = readMotionParts(
    structure,
    findings,
    "as stored",
  );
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
