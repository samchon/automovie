import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieMotionImport } from "@automovie/interface";

import { ImportFault } from "../../fault/ImportFault";
import { takePart } from "../../fault/takePart";
import { integerIndex } from "../../gltf/properties/integerIndex";
import { numericTuple } from "../../gltf/properties/numericTuple";
import { object } from "../../gltf/properties/object";
import { optionalObject } from "../../gltf/properties/optionalObject";
import type { IHumanoidSlot } from "../../gltf/rig/IHumanoidSlot";
import { admitVrmHumanoid } from "../../gltf/rig/admitVrmHumanoid";
import { readVrmHumanBones } from "../../gltf/rig/readVrmHumanBones";
import type { IGltfMotionSource } from "./IGltfMotionSource";
import { VRM_EXPRESSION_PRESETS } from "./VRM_EXPRESSION_PRESETS";
import { openGltfMotion } from "./openGltfMotion";
import { readGltfMotion } from "./readGltfMotion";

/**
 * Reads a VRM animation with the meaning that the file gives its nodes.
 *
 * `leftEye` and `rightEye` are left out of the declared pairs, because the
 * specification gives their motion to the gaze. An expression is the first number of the
 * translation of its node. Key times are the file's own. An entry that breaks the
 * specification is left out with a finding. A file without the extension is read as
 * plain glTF, which declares nothing.
 *
 * @reference [VRM Specification](https://github.com/vrm-c/vrm-specification): VRMA 1.0 animation schema
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): draft and versioned VRMA compatibility
 */
export function readVrmaMotion(
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IGltf,
): IAutoMovieMotionImport {
  const opened: IGltfMotionSource = openGltfMotion(bytes, options);
  const { structure, findings }: IGltfMotionSource = opened;
  const source: IAutoMovieMotionImport = readGltfMotion(
    bytes,
    options,
    opened,
    "vrma",
  );
  const declaration: unknown = optionalObject(
    structure.document.extensions,
    "extensions",
  ).VRMC_vrm_animation;
  if (declaration === undefined) {
    findings.push({
      path: PATH,
      reason:
        "The file declares no VRM animation. It was read as plain glTF, which says nothing of its nodes.",
    });
    return source;
  }
  const extension: Record<string, unknown> = object(declaration, PATH);
  const version: unknown = extension.specVersion;
  if (version === undefined)
    findings.push({
      path: `${PATH}.specVersion`,
      reason: "The file states no specVersion and was read as 1.0.",
    });
  else if (version !== "1.0" && version !== "1.0-draft")
    findings.push({
      path: `${PATH}.specVersion`,
      reason: `The file states the unknown version ${JSON.stringify(version)} and was read as 1.0.`,
    });

  const { nodes, takes }: IAutoMovieMotionImport = source;
  function nodeId(value: unknown, path: string): string {
    integerIndex(value, nodes.length, path, true);
    return nodes[value as number]!.id;
  }
  function record(value: unknown, path: string): Record<string, unknown> {
    return takePart(
      findings,
      (): Record<string, unknown> => optionalObject(value, path),
      {},
      "It was ignored.",
    );
  }

  const slots: IHumanoidSlot[] =
    extension.humanoid === undefined
      ? []
      : admitVrmHumanoid(
          readVrmHumanBones(
            extension,
            "VRMC_vrm_animation",
            nodes.length,
            findings,
          ),
          structure.parentByIndex,
          `${PATH}.humanoid`,
          findings,
          "1.0",
        );
  const boneByNodeId: Map<string, string> = new Map(
    slots.map(
      ({ bone, node }: IHumanoidSlot): [string, string] => [
        nodes[node]!.id,
        bone,
      ],
    ),
  );
  for (let takeIndex: number = 0; takeIndex < takes.length; ++takeIndex) {
    const take = takes[takeIndex]!;
    for (
      let trackIndex: number = 0;
      trackIndex < take.tracks.length;
      ++trackIndex
    ) {
      const { channel } = take.tracks[trackIndex]!;
      if (channel.kind !== "node") continue;
      const bone: string | undefined = boneByNodeId.get(channel.node);
      if (bone === undefined) continue;
      if (channel.path === "scale") {
        findings.push({
          path: `animations[${takeIndex}].channels[${trackIndex}]`,
          reason: `VRMA humanoid bone "${bone}" (${channel.node}) has a scale track, which VRMC_vrm_animation forbids. It was kept.`,
        });
      } else if (bone !== "hips" && channel.path === "translation") {
        findings.push({
          path: `animations[${takeIndex}].channels[${trackIndex}]`,
          reason: `VRMA humanoid bone "${bone}" (${channel.node}) has a translation track; only "hips" may translate. It was kept.`,
        });
      }
    }
  }
  const pairs: IAutoMovieMotionImport.IDeclaredPair[] = slots
    .filter(
      ({ bone }: IHumanoidSlot): boolean =>
        bone !== "leftEye" && bone !== "rightEye",
    )
    .map(
      ({ bone, node }: IHumanoidSlot): IAutoMovieMotionImport.IDeclaredPair => ({
        from: nodes[node]!.id,
        name: bone,
      }),
    );

  const declared: Record<string, unknown> = record(
    extension.expressions,
    `${PATH}.expressions`,
  );
  const channels: IAutoMovieMotionImport.IDeclaredChannel[] = (
    ["preset", "custom"] as const
  ).flatMap(
    (kind: "preset" | "custom"): IAutoMovieMotionImport.IDeclaredChannel[] => {
      const path: string = `${PATH}.expressions.${kind}`;
      return Object.entries(record(declared[kind], path))
        .sort(([left]: [string, unknown], [right]: [string, unknown]): number =>
          AutoMovieGeometryText.compareCodeUnits(left, right),
        )
        .flatMap(
          ([name, value]: [
            string,
            unknown,
          ]): IAutoMovieMotionImport.IDeclaredChannel[] =>
            takePart(
              findings,
              (): IAutoMovieMotionImport.IDeclaredChannel[] => {
                const place: string = `${path}.${name}`;
                const driven: boolean | undefined =
                  VRM_EXPRESSION_PRESETS.get(name);
                if (kind === "preset" && driven !== true)
                  throw new ImportFault(
                    place,
                    driven === false
                      ? "The expression belongs to lookAt."
                      : "VRM defines no such preset.",
                  );
                if (kind === "custom" && driven !== undefined)
                  throw new ImportFault(place, "It repeats the name of a preset.");
                return [
                  {
                    node: nodeId(object(value, place).node, `${place}.node`),
                    path: "translation",
                    component: 0,
                    name,
                  },
                ];
              },
              [],
              "The expression was left out.",
            ),
        );
    },
  );

  function readGaze(): IAutoMovieMotionImport.IGaze | null {
    const path: string = `${PATH}.lookAt`;
    const lookAt: Record<string, unknown> = object(extension.lookAt, path);
    const offset: number[] | null =
      lookAt.offsetFromHeadBone === undefined
        ? null
        : takePart(
            findings,
            (): number[] =>
              numericTuple(
                lookAt.offsetFromHeadBone,
                `${path}.offsetFromHeadBone`,
                [0, 0, 0],
              ),
            null,
            "It was read as not stated.",
          );
    return {
      node:
        lookAt.node === undefined
          ? null
          : takePart(
              findings,
              (): string => nodeId(lookAt.node, `${path}.node`),
              null,
              "No node was taken for the gaze.",
            ),
      offsetFromHeadBone:
        offset === null
          ? null
          : { x: offset[0]!, y: offset[1]!, z: offset[2]! },
    };
  }
  const gaze: IAutoMovieMotionImport.IGaze | null =
    extension.lookAt === undefined
      ? null
      : takePart(findings, readGaze, null, "The gaze was left out.");
  return {
    reading: source.reading,
    nodes,
    takes,
    declared: { pairs, channels, gaze },
  };
}

const PATH: string = "extensions.VRMC_vrm_animation";
