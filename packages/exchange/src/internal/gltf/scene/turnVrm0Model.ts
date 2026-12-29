import type {
  IAutoMovieClip,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { object } from "../properties/object";
import { optionalObject } from "../properties/optionalObject";
import { moveTranslationValues } from "../rig/moveTranslationValues";
import { turnRotationValues } from "../rig/turnRotationValues";
import type { ITurnedModel } from "./ITurnedModel";

/** Half a circle about Y. */
const TURN: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 1, z: 0, w: 0 },
  scale: { x: 1, y: 1, z: 1 },
};

/**
 * Turns a VRM 0.x model by half a circle about Y, so that it faces +Z as glTF and
 * VRM 1.0 models do.
 *
 * Only the root nodes and their tracks change, which carries every mesh, skin and
 * joint along. The `VRM` extension exists in VRM 0.x alone, so its name states the
 * facing even where the file leaves `specVersion` out. A file that declares
 * `VRMC_vrm` too is read as VRM 1.0. Findings name the turn and any version that
 * the format does not define.
 *
 * @reference [VRM Specification](https://github.com/vrm-c/vrm-specification): VRM 0.x to VRM 1.0 facing convention
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): the half turn of an old
 * model
 * @returns The given parts themselves where no turn is due, otherwise new ones.
 */
export function turnVrm0Model(
  document: Record<string, unknown>,
  { nodes, takes }: ITurnedModel,
  findings: IAutoMovieGltfInspection.IFinding[],
): ITurnedModel {
  const extensions: Record<string, unknown> = optionalObject(
    document.extensions,
    "extensions",
  );
  const newer: boolean = extensions.VRMC_vrm !== undefined;
  if (newer === false && extensions.VRM === undefined) return { nodes, takes };
  const path: string = newer ? "extensions.VRMC_vrm" : "extensions.VRM";
  const { specVersion }: Record<string, unknown> = object(
    newer ? extensions.VRMC_vrm : extensions.VRM,
    path,
  );
  const known: readonly unknown[] = newer ? ["1.0", "1.0-beta"] : ["0.0"];
  if (known.includes(specVersion) === false)
    findings.push({
      path: `${path}.specVersion`,
      reason:
        (specVersion === undefined
          ? "The file states no version"
          : `The file states the unknown version ${JSON.stringify(specVersion)}`) +
        ` and was read as VRM ${newer ? "1.0" : "0.x"}.`,
    });
  if (newer) return { nodes, takes };
  findings.push({
    path,
    reason:
      "A VRM 0.x model faces -Z. Its root nodes and their tracks were turned by " +
      "180 degrees about Y to face +Z. A drawing made from the file itself needs the same turn.",
  });
  const roots: Set<string> = new Set<string>(
    nodes
      .filter(({ parent }: IAutoMovieGltfInspection.INode): boolean => parent === null)
      .map(({ id }: IAutoMovieGltfInspection.INode): string => id),
  );
  return {
    nodes: nodes.map(
      (node: IAutoMovieGltfInspection.INode): IAutoMovieGltfInspection.INode =>
        roots.has(node.id)
          ? {
              ...node,
              transform: {
                translation: {
                  x: 0 - node.transform.translation.x,
                  y: 0 + node.transform.translation.y,
                  z: 0 - node.transform.translation.z,
                },
                rotation: {
                  x: 0 + node.transform.rotation.z,
                  y: 0 + node.transform.rotation.w,
                  z: 0 - node.transform.rotation.x,
                  w: 0 - node.transform.rotation.y,
                },
                scale: {
                  x: node.transform.scale.x,
                  y: node.transform.scale.y,
                  z: node.transform.scale.z,
                },
              },
              // In column-major order the rows of X and Z hold the even entries.
              matrix:
                node.matrix?.map((value: number, index: number): number =>
                  index % 2 === 0 ? 0 - value : value,
                ) ?? null,
            }
          : node,
    ),
    takes: takes.map(
      (take: IAutoMovieClip): IAutoMovieClip => ({
        ...take,
        tracks: take.tracks.map((track: IAutoMovieTrack): IAutoMovieTrack => {
          const { channel, values }: IAutoMovieTrack = track;
          if (channel.kind !== "node" || roots.has(channel.node) === false)
            return track;
          if (channel.path === "translation")
            return { ...track, values: moveTranslationValues(track, TURN) };
          if (channel.path === "rotation")
            return {
              ...track,
              values: turnRotationValues(values, TURN.rotation, {
                x: 0,
                y: 0,
                z: 0,
                w: 1,
              }),
            };
          return track;
        }),
      }),
    ),
  };
}
