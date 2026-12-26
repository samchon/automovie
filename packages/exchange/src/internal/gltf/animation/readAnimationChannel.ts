import type {
  IAutoMovieNodeChannel,
  IAutoMovieTrack,
} from "@automovie/interface";

import { ImportFault } from "../../fault/ImportFault";
import type { IGltfStructure } from "../IGltfStructure";
import { integerIndex } from "../properties/integerIndex";
import { object } from "../properties/object";
import { motionInterpolation } from "../scene/motionInterpolation";
import { ANIMATION_OUTPUTS } from "./ANIMATION_OUTPUTS";
import type { IReadAnimationChannelProps } from "./IReadAnimationChannelProps";
import { countMorphTargets } from "./countMorphTargets";
import { readAnimationTimes } from "./readAnimationTimes";
import { readAnimationValues } from "./readAnimationValues";

/**
 * Reads one animation channel as a track that owns its values and shares its key times
 * with the channels on the same clock.
 *
 * A channel on a node with a matrix still moves that part of the node, which the
 * format forbids, so a finding says it.
 */
export function readAnimationChannel({
  structure,
  channel: value,
  path,
  samplers,
  samplerPath: samplersPath,
  clocks,
  moved,
  findings,
}: IReadAnimationChannelProps): IAutoMovieTrack {
  const { nodes, source }: IGltfStructure = structure;
  const channel: Record<string, unknown> = object(value, path);
  const target: Record<string, unknown> = object(
    channel.target,
    `${path}.target`,
  );
  if (target.node === undefined || target.path === "pointer")
    throw new ImportFault(`${path}.target`, "It moves no property of a node.");
  integerIndex(target.node, nodes.length, `${path}.target.node`);
  if (
    typeof target.path !== "string" ||
    Object.hasOwn(ANIMATION_OUTPUTS, target.path) === false
  )
    throw new ImportFault(
      `${path}.target.path`,
      `${JSON.stringify(target.path)} is not translation, rotation, scale or weights.`,
    );
  const nodeIndex: number = target.node as number;
  const property: IAutoMovieNodeChannel["path"] =
    target.path as IAutoMovieNodeChannel["path"];
  const key: string = `${nodeIndex} ${property}`;
  if (moved.has(key))
    throw new ImportFault(
      path,
      `An earlier channel already moves the ${property} of nodes[${nodeIndex}].`,
    );

  integerIndex(channel.sampler, samplers.length, `${path}.sampler`, true);
  const samplerPath: string = `${samplersPath}[${channel.sampler as number}]`;
  const sampler: Record<string, unknown> = object(
    samplers[channel.sampler as number],
    samplerPath,
  );
  const interpolation: IAutoMovieTrack["interpolation"] = motionInterpolation(
    sampler.interpolation,
    `${samplerPath}.interpolation`,
    findings,
  );
  const times: number[] =
    clocks.get(sampler.input) ??
    readAnimationTimes(source, sampler.input, `${samplerPath}.input`);
  clocks.set(sampler.input, times);
  const node: Record<string, unknown> = object(
    nodes[nodeIndex],
    `nodes[${nodeIndex}]`,
  );
  const values: number[] = readAnimationValues({
    source,
    accessor: sampler.output,
    path: `${samplerPath}.output`,
    property,
    interpolation,
    keyframes: times.length,
    morphs:
      property === "weights" ? countMorphTargets(node, structure.meshes) : null,
    findings,
  });
  if (property !== "weights" && node.matrix !== undefined)
    findings.push({
      path,
      reason: `nodes[${nodeIndex}] declares a matrix, which no animation may move. The channel moves the ${property} of its parts.`,
    });
  moved.add(key);
  return {
    channel: { kind: "node", node: `node_${nodeIndex}`, path: property },
    times,
    values,
    interpolation,
  };
}
