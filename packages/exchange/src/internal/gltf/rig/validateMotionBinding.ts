import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieExternalMotionNativeHandoff,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IInspectedBoneBasisResult } from "./IInspectedBoneBasisResult";
import type {
  IValidateMotionBindingProps,
} from "./IValidateMotionBindingProps";
import { assertTransformMatches } from "./assertTransformMatches";
import { cloneSkeleton } from "./cloneSkeleton";
import { inspectedBoneBasis } from "./inspectedBoneBasis";

/**
 * Verify all animated nodes and mapped rests before detaching the source rig.
 *
 * `helpers` holds, by mapped node, the rotation of the static nodes its rest
 * folds.
 */
export function validateMotionBinding(props: IValidateMotionBindingProps): {
  binding: Pick<
    IAutoMovieExternalMotionNativeHandoff,
    "sourceRig" | "mapping"
  >;
  helpers: Map<string, IAutoMovieQuaternion>;
} {
  const sourceRig: IAutoMovieSkeleton = props.decision.sourceRig;
  if (sourceRig.id.trim().length === 0)
    throw new Error("External motion source rig id must be non-blank.");
  if (sourceRig.bones.length === 0)
    throw new Error("External motion source rig has no bones.");

  const sourceBones: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map<
    AutoMovieHumanoidBone,
    IAutoMovieBone
  >();
  for (const bone of sourceRig.bones) {
    if (sourceBones.has(bone.bone))
      throw new Error(
        `External motion source rig duplicates bone "${bone.bone}".`,
      );
    sourceBones.set(bone.bone, bone);
  }
  if (sourceBones.has("hips") === false)
    throw new Error(
      'External motion source rig is missing required bone "hips".',
    );

  const mapping: IAutoMovieImportedNodeBoneMapping[] = props.decision.mapping;
  if (mapping.length === 0)
    throw new Error("External motion semantic mapping must not be empty.");
  const availableNodes: Map<string, IAutoMovieExternalMotionNodeInspection> =
    new Map<string, IAutoMovieExternalMotionNodeInspection>(
      props.nodes.map(
        (
          node: IAutoMovieExternalMotionNodeInspection,
        ): [string, IAutoMovieExternalMotionNodeInspection] => [node.id, node],
      ),
    );
  const nodeToBone: Map<string, AutoMovieHumanoidBone> = new Map<
    string,
    AutoMovieHumanoidBone
  >();
  const mappedBones: Set<AutoMovieHumanoidBone> =
    new Set<AutoMovieHumanoidBone>();
  for (const entry of mapping) {
    if (availableNodes.has(entry.node) === false)
      throw new Error(
        `External motion mapping node "${entry.node}" is not present in the inspected source.`,
      );
    if (sourceBones.has(entry.bone) === false)
      throw new Error(
        `External motion mapping bone "${entry.bone}" is absent from source rig "${sourceRig.id}".`,
      );
    if (nodeToBone.has(entry.node))
      throw new Error(
        `External motion mapping duplicates node "${entry.node}".`,
      );
    if (mappedBones.has(entry.bone))
      throw new Error(
        `External motion mapping duplicates bone "${entry.bone}".`,
      );
    nodeToBone.set(entry.node, entry.bone);
    mappedBones.add(entry.bone);
  }
  for (const track of props.take.tracks) {
    if (track.channel.kind !== "node")
      throw new Error(
        "External motion semantic conversion supports only node tracks.",
      );
    const bone: AutoMovieHumanoidBone | undefined = nodeToBone.get(
      track.channel.node,
    );
    if (bone === undefined)
      throw new Error(
        `External motion track node "${track.channel.node}" has no explicit semantic mapping.`,
      );
    if (track.channel.path === "translation" && bone !== "hips")
      throw new Error(
        `External motion translation for node "${track.channel.node}" must map to hips.`,
      );
    if (track.channel.path === "scale" || track.channel.path === "weights")
      throw new Error(
        `External motion ${track.channel.path} channel for node "${track.channel.node}" is unsupported by humanoid motion conversion.`,
      );
  }
  const helpers: Map<string, IAutoMovieQuaternion> = new Map();
  for (const entry of mapping) {
    const bone: IAutoMovieBone = sourceBones.get(entry.bone)!;
    const expected: IInspectedBoneBasisResult = inspectedBoneBasis(
      availableNodes.get(entry.node)!,
      availableNodes,
      nodeToBone,
    );
    if (bone.parent !== expected.parent)
      throw new Error(
        `External motion source rig bone "${entry.bone}" parent ${JSON.stringify(bone.parent)} does not match inspected parent ${JSON.stringify(expected.parent)}.`,
      );
    assertTransformMatches(entry.bone, bone.rest, expected.rest);
    if (expected.helper !== null) helpers.set(entry.node, expected.helper);
  }
  return {
    binding: {
      sourceRig: cloneSkeleton(sourceRig),
      mapping: mapping
        .map(
          (
            entry: IAutoMovieImportedNodeBoneMapping,
          ): IAutoMovieImportedNodeBoneMapping => ({ ...entry }),
        )
        .sort(
          (
            left: IAutoMovieImportedNodeBoneMapping,
            right: IAutoMovieImportedNodeBoneMapping,
          ): number =>
            AutoMovieGeometryText.compareCodeUnits(left.node, right.node),
        ),
    },
    helpers,
  };
}
