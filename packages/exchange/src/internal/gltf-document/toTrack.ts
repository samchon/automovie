import type {
  AutoMovieInterpolation,
  IAutoMovieTrack,
} from "@automovie/interface";
import type {
  Accessor,
  AnimationChannel,
  AnimationSampler,
  Node,
} from "@gltf-transform/core";

import {
  findUnorderedGltfKeyframe,
} from "../gltf/animation/findUnorderedGltfKeyframe";
import type { AutoMovieNodeTrackPath } from "./AutoMovieNodeTrackPath";
import { COMPONENTS } from "./COMPONENTS";
import { INTERPOLATIONS } from "./INTERPOLATIONS";
import { accessorValues } from "./accessorValues";

/** Lower a single glTF animation channel to a flat SDK track. */
export function toTrack(
  channel: AnimationChannel,
  idByNode: Map<Node, string>,
): IAutoMovieTrack {
  const target: Node | null = channel.getTargetNode();
  if (target === null) throw new Error("animation channel must target a node");
  const targetId: string = idByNode.get(target)!;
  function fail(message: string): never {
    throw new Error(`animation channel for node "${targetId}" ${message}`);
  }

  const targetPath: string | null = channel.getTargetPath();
  if (targetPath === null || Object.hasOwn(COMPONENTS, targetPath) === false)
    return fail(
      `target path must be translation, rotation, scale, or weights, but was ${JSON.stringify(targetPath)}`,
    );
  const path: AutoMovieNodeTrackPath = targetPath as AutoMovieNodeTrackPath;

  const sampler: AnimationSampler | null = channel.getSampler();
  if (sampler === null) return fail("must have a sampler");
  const input: Accessor | null = sampler.getInput();
  if (input === null) return fail("must have input times");
  const output: Accessor | null = sampler.getOutput();
  if (output === null) return fail("must have output values");

  const times: number[] | null = accessorValues(input);
  if (times === null) return fail("input times must have data");
  if (times.length === 0) return fail("input times must not be empty");
  const values: number[] | null = accessorValues(output);
  if (values === null) return fail("output values must have data");
  if (values.length === 0) return fail("output values must not be empty");

  // glTF reads an absent interpolation as LINEAR; a sampler built in code
  // without one reports `undefined` despite the declared string type.
  const rawInterpolation: string =
    (sampler.getInterpolation() as string | undefined) ?? "LINEAR";
  const interpolation: AutoMovieInterpolation | undefined = Object.hasOwn(
    INTERPOLATIONS,
    rawInterpolation,
  )
    ? INTERPOLATIONS[rawInterpolation]
    : undefined;
  if (interpolation === undefined)
    return fail(
      `interpolation must be LINEAR, STEP, or CUBICSPLINE, but was ${JSON.stringify(rawInterpolation)}`,
    );

  const unordered: number = findUnorderedGltfKeyframe(times);
  if (unordered !== -1)
    return fail(
      `input times must be non-negative and strictly increasing, but key ${unordered} is ${times[unordered]}`,
    );

  const perKeyframeGroup: number =
    times.length * (interpolation === "cubicspline" ? 3 : 1);
  const fixed: number | null = COMPONENTS[path];
  if (fixed !== null) {
    const expected: number = perKeyframeGroup * fixed;
    if (values.length !== expected)
      return fail(
        `${path} output values length must be ${expected}, but was ${values.length}`,
      );
  } else if (values.length % perKeyframeGroup !== 0)
    return fail(
      `weights output values length must be a multiple of ${perKeyframeGroup}, but was ${values.length}`,
    );

  return {
    channel: { kind: "node", node: targetId, path },
    times,
    values,
    interpolation,
  };
}
