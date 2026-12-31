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
 * @param clocks Key times, or the refusal of them, by their accessor, shared by the
 *   tracks of the clip. A channel adds its own.
 * @param at Place of the channel in the document.
 * @param findings Receives what was read in another way than written.
 */
export function toTrack(
  channel: AnimationChannel,
  idByNode: Map<Node, string>,
  clocks: Map<Accessor, number[] | string>,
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
  if (input === null) return fail("Its sampler has no key times.");
  // One accessor is read and judged once, and a refusal stays its refusal.
  let times: number[] | string | undefined = clocks.get(input);
  if (times === undefined) {
    times = readClock(input);
    clocks.set(input, times);
  }
  if (typeof times === "string") return fail(times);
  const output: Accessor | null = sampler.getOutput();
  const values: number[] | null = output === null
    ? null
    : accessorValues(output);
  if (values === null || values.length === 0)
    return fail("Its sampler has no values.");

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

/** The key times of an accessor, or why it is no clock. */
function readClock(input: Accessor): number[] | string {
  const times: number[] | null = accessorValues(input);
  if (times === null || times.length === 0)
    return "Its sampler has no key times.";
  const unordered: number = findUnorderedGltfKeyframe(times);
  return unordered === -1
    ? times
    : `Key ${unordered} is at ${times[unordered]}, but key times must start from zero on and rise.`;
}
