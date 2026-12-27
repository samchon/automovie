import type {
  AutoMovieInterpolation,
  IAutoMovieNodeChannel,
  IAutoMovieTrack,
} from "@automovie/interface";
import type {
  Accessor,
  AnimationChannel,
  AnimationSampler,
  Node,
} from "@gltf-transform/core";

import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../fault/ImportFault";
import { ACCESSOR_SHAPES } from "../gltf/accessor/ACCESSOR_SHAPES";
import { ANIMATION_OUTPUTS } from "../gltf/animation/ANIMATION_OUTPUTS";
import {
  findUnorderedGltfKeyframe,
} from "../gltf/animation/findUnorderedGltfKeyframe";
import { motionInterpolation } from "../gltf/scene/motionInterpolation";
import { accessorValues } from "./accessorValues";

/**
 * Lower a single glTF animation channel to a flat SDK track.
 *
 * @param clocks Key times by their accessor, shared by the tracks of the clip. A channel
 *   adds its own.
 * @param at Place of the channel in the document.
 * @param findings Receives what was read in another way than written.
 */
export function toTrack(
  channel: AnimationChannel,
  idByNode: Map<Node, string>,
  clocks: Map<Accessor, number[]>,
  at: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieTrack {
  function fail(message: string): never {
    throw new ImportFault(at, message);
  }
  const target: Node | null = channel.getTargetNode();
  if (target === null) return fail("The channel targets no node.");
  const targetId: string = idByNode.get(target)!;

  const targetPath: string | null = channel.getTargetPath();
  if (
    targetPath === null ||
    Object.hasOwn(ANIMATION_OUTPUTS, targetPath) === false
  )
    return fail(
      `Its target path ${JSON.stringify(targetPath)} is not translation, rotation, scale or weights.`,
    );
  const path: IAutoMovieNodeChannel["path"] =
    targetPath as IAutoMovieNodeChannel["path"];

  const sampler: AnimationSampler | null = channel.getSampler();
  if (sampler === null) return fail("The channel has no sampler.");
  const input: Accessor | null = sampler.getInput();
  const times: number[] | null =
    input === null ? null : (clocks.get(input) ?? accessorValues(input));
  if (input !== null && times !== null) clocks.set(input, times);
  if (times === null || times.length === 0)
    return fail("Its sampler has no key times.");
  const output: Accessor | null = sampler.getOutput();
  const values: number[] | null = output === null
    ? null
    : accessorValues(output);
  if (values === null || values.length === 0)
    return fail("Its sampler has no values.");

  const unordered: number = findUnorderedGltfKeyframe(times);
  if (unordered !== -1)
    return fail(
      `Key ${unordered} is at ${times[unordered]}, but key times must start from zero on and rise.`,
    );
  const interpolation: AutoMovieInterpolation = motionInterpolation(
    sampler.getInterpolation(),
    at,
    findings,
  );

  const perKeyframeGroup: number =
    times.length * (interpolation === "cubicspline" ? 3 : 1);
  const fixed: number | null =
    path === "weights"
      ? null
      : ACCESSOR_SHAPES.get(ANIMATION_OUTPUTS[path].type)!.rows;
  if (fixed !== null) {
    const expected: number = perKeyframeGroup * fixed;
    if (values.length !== expected)
      return fail(
        `Its ${path} keys need ${expected} numbers, but ${values.length} are there.`,
      );
  } else if (values.length % perKeyframeGroup !== 0)
    return fail(
      `Its weights need a multiple of ${perKeyframeGroup} numbers, but ${values.length} are there.`,
    );

  return {
    channel: { kind: "node", node: targetId, path },
    times,
    values,
    interpolation,
  };
}
