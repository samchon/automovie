import type {
  IAutoMovieClip,
  IAutoMovieNodeChannel,
  IAutoMovieTrack,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { optionalArray } from "../properties/optionalArray";
import { optionalName } from "../properties/optionalName";
import { requiredArray } from "../properties/requiredArray";
import { motionInterpolation } from "../scene/motionInterpolation";
import { ANIMATION_OUTPUTS } from "./ANIMATION_OUTPUTS";
import { readAnimationTimes } from "./readAnimationTimes";
import { readAnimationValues } from "./readAnimationValues";
import { readGltfClipDuration } from "./readGltfClipDuration";

/**
 * Reads each animation as one clip of node tracks, in source order.
 *
 * Every track owns its times and values. A channel that moves no node property,
 * as an extension may declare, is left out with a finding. Weights are kept for a
 * node without morph targets too, because a motion file may leave the mesh out.
 *
 * @reference Khronos glTF 2.0 specification, section 3.11 "Animations".
 */
export function readGltfTakes(
  structure: IGltfStructure,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieClip[] {
  const { nodes, meshes, source, animations }: IGltfStructure = structure;
  /** Morph targets of a node's mesh. All its primitives have equally many. */
  function morphsOf(node: Record<string, unknown>): number | null {
    if (node.mesh === undefined) return null;
    const path: string = `meshes[${node.mesh as number}].primitives`;
    const [primitive]: unknown[] = requiredArray(
      object(meshes[node.mesh as number], path).primitives,
      path,
    );
    const { length }: unknown[] = optionalArray(
      object(primitive, `${path}[0]`).targets,
      `${path}[0].targets`,
    );
    return length === 0 ? null : length;
  }
  return animations.map((value: unknown, index: number): IAutoMovieClip => {
    const path: string = `animations[${index}]`;
    const animation: Record<string, unknown> = object(value, path);
    const samplers: unknown[] = requiredArray(
      animation.samplers,
      `${path}.samplers`,
    );
    const channels: unknown[] = requiredArray(
      animation.channels,
      `${path}.channels`,
    );
    if (samplers.length === 0 || channels.length === 0)
      throw new Error(`${path} needs at least one sampler and channel.`);
    const moved: Set<string> = new Set<string>();
    const tracks: IAutoMovieTrack[] = channels.flatMap(
      (channelValue: unknown, place: number): IAutoMovieTrack[] => {
        const channelPath: string = `${path}.channels[${place}]`;
        const channel: Record<string, unknown> = object(channelValue, channelPath);
        integerIndex(
          channel.sampler,
          samplers.length,
          `${channelPath}.sampler`,
          true,
        );
        const target: Record<string, unknown> = object(
          channel.target,
          `${channelPath}.target`,
        );
        if (target.node === undefined || target.path === "pointer") {
          findings.push({
            path: `${channelPath}.target`,
            reason: "The channel moves no node property and was left out.",
          });
          return [];
        }
        integerIndex(target.node, nodes.length, `${channelPath}.target.node`);
        const nodeIndex: number = target.node as number;
        if (
          typeof target.path !== "string" ||
          Object.hasOwn(ANIMATION_OUTPUTS, target.path) === false
        )
          throw new Error(
            `${channelPath}.target.path must be translation, rotation, scale, or weights.`,
          );
        const property: IAutoMovieNodeChannel["path"] =
          target.path as IAutoMovieNodeChannel["path"];
        const key: string = `${nodeIndex} ${property}`;
        if (moved.has(key))
          throw new Error(
            `${channelPath} duplicates the ${property} channel for node ${nodeIndex}.`,
          );
        moved.add(key);
        const node: Record<string, unknown> = object(
          nodes[nodeIndex],
          `nodes[${nodeIndex}]`,
        );
        if (property !== "weights" && node.matrix !== undefined)
          throw new Error(
            `${channelPath} moves nodes[${nodeIndex}], which declares a matrix.`,
          );
        const samplerPath: string = `${path}.samplers[${channel.sampler as number}]`;
        const sampler: Record<string, unknown> = object(
          samplers[channel.sampler as number],
          samplerPath,
        );
        for (const side of ["input", "output"])
          integerIndex(
            sampler[side],
            source.accessors.length,
            `${samplerPath}.${side}`,
            true,
          );
        const interpolation: IAutoMovieTrack["interpolation"] =
          motionInterpolation(
            sampler.interpolation,
            `${samplerPath}.interpolation`,
          );
        const times: number[] = readAnimationTimes(
          source,
          sampler.input as number,
          `${samplerPath}.input`,
        );
        const values: number[] = readAnimationValues({
          source,
          accessor: sampler.output as number,
          path: `${samplerPath}.output`,
          property,
          interpolation,
          keyframes: times.length,
          morphs: property === "weights" ? morphsOf(node) : null,
          findings,
        });
        return [
          {
            channel: { kind: "node", node: `node_${nodeIndex}`, path: property },
            times,
            values,
            interpolation,
          },
        ];
      },
    );
    return {
      id: `clip_${index}`,
      name: optionalName(animation.name, path),
      duration: readGltfClipDuration(tracks),
      loop: "none",
      tracks,
    };
  });
}
