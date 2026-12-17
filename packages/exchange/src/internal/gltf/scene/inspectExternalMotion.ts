import type {
  IAutoMovieClip,
  IAutoMovieExternalMotionInspection,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieTrack,
} from "@automovie/interface";

import {
  MOTION_INTERPRETATION_PROFILE,
} from "../MOTION_INTERPRETATION_PROFILE";
import { readMotionAccessor } from "../accessor/readMotionAccessor";
import {
  findUnorderedGltfKeyframe,
} from "../animation/findUnorderedGltfKeyframe";
import { readGltfClipDuration } from "../animation/readGltfClipDuration";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { requiredArray } from "../properties/requiredArray";
import type { AutoMovieMotionTargetPath } from "./AutoMovieMotionTargetPath";
import type {
  IInspectExternalMotionProps,
} from "./IInspectExternalMotionProps";
import { MOTION_OUTPUT_TYPES } from "./MOTION_OUTPUT_TYPES";
import { inspectExternalMotionNodes } from "./inspectExternalMotionNodes";
import { motionInterpolation } from "./motionInterpolation";
import { validateMotionOutput } from "./validateMotionOutput";

/**
 * Normalize glTF animation samplers into deterministic node tracks.
 *
 * Empty animation inventories return undefined. Otherwise source-order clips
 * and channel-order tracks own independent FLOAT keyframe copies, even when
 * samplers share accessors. Times must be nonnegative and strictly increasing;
 * output arity follows path and interpolation, with only quaternion value
 * groups checked within 1e-4 of unit magnitude. Cubic tangents remain unchanged
 * and weight arity is not checked against the target mesh's morph count.
 * Missing interpolation means LINEAR; unknown interpolation, duplicate
 * node/path channels and malformed data throw with the field path.
 */
export function inspectExternalMotion(
  props: IInspectExternalMotionProps,
): IAutoMovieExternalMotionInspection | undefined {
  if (props.animations.length === 0) return undefined;
  const nodes: IAutoMovieExternalMotionNodeInspection[] =
    inspectExternalMotionNodes(props.nodes, props.parentByIndex);
  const nodeIds: string[] = nodes.map(
    (node: IAutoMovieExternalMotionNodeInspection): string => node.id,
  );
  // Shared accessors reuse FLOAT decoding; each track owns a copy and
  // still checks its times, interpolation-specific arity and quaternion values.
  const decoded: Map<string, number[]> = new Map<string, number[]>();
  function readOnce(
    accessorIndex: number,
    expectedType: "SCALAR" | "VEC3" | "VEC4",
    path: string,
  ): number[] {
    const key: string = `${accessorIndex}:${expectedType}`;
    let values: number[] | undefined = decoded.get(key);
    if (values === undefined) {
      values = readMotionAccessor(
        props.source,
        accessorIndex,
        expectedType,
        path,
      );
      decoded.set(key, values);
    }
    return values.slice();
  }
  const takes: IAutoMovieClip[] = props.animations.map(
    (value: unknown, animationIndex: number): IAutoMovieClip => {
      const animation: Record<string, unknown> = object(
        value,
        `animations[${animationIndex}]`,
      );
      const samplers: unknown[] = requiredArray(
        animation.samplers,
        `animations[${animationIndex}].samplers`,
      );
      const channels: unknown[] = requiredArray(
        animation.channels,
        `animations[${animationIndex}].channels`,
      );
      if (samplers.length === 0 || channels.length === 0)
        throw new Error(
          `animations[${animationIndex}] needs at least one sampler and channel.`,
        );
      const targets: Set<string> = new Set<string>();
      const tracks: IAutoMovieTrack[] = channels.map(
        (channelValue: unknown, channelIndex: number): IAutoMovieTrack => {
          const channelPath: string = `animations[${animationIndex}].channels[${channelIndex}]`;
          const channel: Record<string, unknown> = object(
            channelValue,
            channelPath,
          );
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
          integerIndex(
            target.node,
            props.nodes.length,
            `${channelPath}.target.node`,
            true,
          );
          if (
            typeof target.path !== "string" ||
            Object.hasOwn(MOTION_OUTPUT_TYPES, target.path) === false
          )
            throw new Error(
              `${channelPath}.target.path must be translation, rotation, scale, or weights.`,
            );
          const targetPath: AutoMovieMotionTargetPath =
            target.path as AutoMovieMotionTargetPath;
          const targetKey: string = `${String(target.node)}\u0000${targetPath}`;
          if (targets.has(targetKey))
            throw new Error(
              `${channelPath} duplicates the ${targetPath} channel for node ${String(target.node)}.`,
            );
          targets.add(targetKey);

          const samplerPath: string = `animations[${animationIndex}].samplers[${String(channel.sampler)}]`;
          const sampler: Record<string, unknown> = object(
            samplers[channel.sampler as number],
            samplerPath,
          );
          integerIndex(
            sampler.input,
            props.source.accessors.length,
            `${samplerPath}.input`,
            true,
          );
          integerIndex(
            sampler.output,
            props.source.accessors.length,
            `${samplerPath}.output`,
            true,
          );
          const interpolation: IAutoMovieTrack["interpolation"] =
            motionInterpolation(
              sampler.interpolation,
              `${samplerPath}.interpolation`,
            );
          const times: number[] = readOnce(
            sampler.input as number,
            "SCALAR",
            `${samplerPath}.input`,
          );
          const values: number[] = readOnce(
            sampler.output as number,
            MOTION_OUTPUT_TYPES[targetPath],
            `${samplerPath}.output`,
          );
          if (findUnorderedGltfKeyframe(times) !== -1)
            throw new Error(
              `${samplerPath}.input keyframe times must be non-negative and strictly increasing.`,
            );
          validateMotionOutput({
            path: `${samplerPath}.output`,
            targetPath,
            interpolation,
            keyframes: times.length,
            values,
          });
          return {
            channel: {
              kind: "node",
              node: nodeIds[target.node as number]!,
              path: targetPath,
            },
            times,
            values,
            interpolation,
          };
        },
      );
      const name: unknown = animation.name;
      if (name !== undefined && typeof name !== "string")
        throw new Error(`animations[${animationIndex}].name must be a string.`);
      return {
        id: `clip_${animationIndex}`,
        name: name === undefined || name.length === 0 ? null : name,
        duration: readGltfClipDuration(tracks),
        loop: "none",
        tracks,
      };
    },
  );
  return {
    path: props.path,
    byteLength: props.byteLength,
    interpretation: MOTION_INTERPRETATION_PROFILE,
    nodes,
    nodeIds,
    takes,
  };
}
