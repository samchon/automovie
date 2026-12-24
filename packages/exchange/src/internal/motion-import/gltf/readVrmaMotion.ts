import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import type { IParsedContainer } from "../../gltf/container/IParsedContainer";
import { readGltfContainer } from "../../gltf/container/readGltfContainer";
import { numericTuple } from "../../gltf/properties/numericTuple";
import { object } from "../../gltf/properties/object";
import { optionalObject } from "../../gltf/properties/optionalObject";
import { validNodeIndex } from "../../gltf/properties/validNodeIndex";
import type { IHumanoidSlot } from "../../gltf/rig/IHumanoidSlot";
import { admitVrmHumanoid } from "../../gltf/rig/admitVrmHumanoid";
import { readVrmHumanBones } from "../../gltf/rig/readVrmHumanBones";
import { VRM_EXPRESSION_PRESETS } from "./VRM_EXPRESSION_PRESETS";
import { readGltfMotion } from "./readGltfMotion";

const PATH: string = "extensions.VRMC_vrm_animation";

/**
 * Reads a VRM animation, whose nodes are named by the file instead of guessed.
 *
 * A declared humanoid needs every required VRM bone. `leftEye` and `rightEye` are
 * left out of the mapping, because the specification gives their motion to the
 * gaze. Key times are the file's own.
 *
 * Follows `VRMC_vrm_animation-1.0/README.md` in vrm-c's `vrm-specification` at
 * 94e82dd346. The admitted versions are those of `VRMAnimationLoaderPlugin.ts` in
 * pixiv's three-vrm at 52e006029a, which also reads a draft and an unversioned
 * file as 1.0. MIT License, Copyright (c) 2019-2026 pixiv Inc.
 */
export function readVrmaMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IGltf,
): IAutoMovieMotionImport {
  const container: IParsedContainer = readGltfContainer(bytes);
  const source: IAutoMovieMotionImport = readGltfMotion(
    bytes,
    options,
    container,
    "vrma",
  );
  const extensions: Record<string, unknown> = optionalObject(
    object(container.json, "glTF root").extensions,
    "extensions",
  );
  const extension: Record<string, unknown> = object(
    extensions.VRMC_vrm_animation,
    PATH,
  );
  const version: unknown = extension.specVersion;
  if (version !== undefined && version !== "1.0" && version !== "1.0-draft")
    throw new Error(
      `${PATH}.specVersion ${JSON.stringify(version)} is unsupported; expected "1.0".`,
    );

  const { nodes, takes }: IAutoMovieMotionImport = source;
  function nodeId(value: unknown, path: string): string {
    if (validNodeIndex(value, nodes.length) === false)
      throw new Error(`${path} does not resolve to a node.`);
    return nodes[value as number]!.id;
  }

  const slots: IHumanoidSlot[] =
    extension.humanoid === undefined
      ? []
      : readVrmHumanBones(extension, "VRMC_vrm_animation", nodes.length);
  if (extension.humanoid !== undefined)
    admitVrmHumanoid(slots, parentIndices(nodes), "VRM animation humanoid");
  const mapping: IAutoMovieImportedNodeBoneMapping[] = slots
    .filter(
      ({ bone }: IHumanoidSlot): boolean =>
        bone !== "leftEye" && bone !== "rightEye",
    )
    .map(
      ({ bone, node }: IHumanoidSlot): IAutoMovieImportedNodeBoneMapping => ({
        node: nodes[node]!.id,
        bone,
      }),
    );

  const declared: Record<string, unknown> = optionalObject(
    extension.expressions,
    `${PATH}.expressions`,
  );
  const expressions: IAutoMovieMotionImport.IExpression[] = (
    ["preset", "custom"] as const
  ).flatMap(
    (kind: "preset" | "custom"): IAutoMovieMotionImport.IExpression[] => {
      const path: string = `${PATH}.expressions.${kind}`;
      return Object.entries(optionalObject(declared[kind], path))
        .sort(([left]: [string, unknown], [right]: [string, unknown]): number =>
          AutoMovieGeometryText.compareCodeUnits(left, right),
        )
        .map(
          ([name, value]: [
            string,
            unknown,
          ]): IAutoMovieMotionImport.IExpression => {
            const driven: boolean | undefined = VRM_EXPRESSION_PRESETS.get(name);
            if (kind === "preset" && driven !== true)
              throw new Error(
                `${path} cannot declare "${name}", ${driven === false ? "which belongs to lookAt" : "which VRM does not define"}.`,
              );
            if (kind === "custom" && driven !== undefined)
              throw new Error(`${path} repeats the preset name "${name}".`);
            return {
              name,
              kind,
              node: nodeId(
                object(value, `${path}.${name}`).node,
                `${path}.${name}.node`,
              ),
            };
          },
        );
    },
  );

  const lookAt: Record<string, unknown> = optionalObject(
    extension.lookAt,
    `${PATH}.lookAt`,
  );
  const offset: number[] | null =
    lookAt.offsetFromHeadBone === undefined
      ? null
      : numericTuple(
          lookAt.offsetFromHeadBone,
          `${PATH}.lookAt.offsetFromHeadBone`,
          [0, 0, 0],
        );
  return {
    reading: source.reading,
    nodes,
    takes,
    mapping,
    ...(expressions.length === 0 ? {} : { expressions }),
    ...(extension.lookAt === undefined
      ? {}
      : {
          lookAt: {
            node:
              lookAt.node === undefined
                ? null
                : nodeId(lookAt.node, `${PATH}.lookAt.node`),
            offsetFromHeadBone:
              offset === null
                ? null
                : { x: offset[0]!, y: offset[1]!, z: offset[2]! },
          },
        }),
  };
}

function parentIndices(
  nodes: readonly IAutoMovieExternalMotionNodeInspection[],
): (number | undefined)[] {
  const places: Map<string, number> = new Map(
    nodes.map(
      ({ id, index }: IAutoMovieExternalMotionNodeInspection): [
        string,
        number,
      ] => [id, index],
    ),
  );
  return nodes.map(
    ({ parent }: IAutoMovieExternalMotionNodeInspection): number | undefined =>
      parent === null ? undefined : places.get(parent),
  );
}
