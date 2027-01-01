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
import { admitAnimationValues } from "../gltf/animation/admitAnimationValues";
import { ANIMATION_OUTPUTS } from "../gltf/animation/ANIMATION_OUTPUTS";
import { motionInterpolation } from "../gltf/scene/motionInterpolation";
import { accessorValues } from "./accessorValues";

/**
 * Lower a single glTF animation channel to a flat SDK track.
 *
 * @param clock Resolve key times shared within the take.
 * @param at Place of the channel in the document.
 * @param findings Receives what was read in another way than written.
 */
export function toTrack(
  channel: AnimationChannel,
  idByNode: Map<Node, string>,
  clock: (input: Accessor, path: string, take: number) => number[],
  take: number,
  moved: Set<string>,
  at: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieTrack {
  function fail(message: string): never {
    throw new ImportFault(at, message);
  }
  const target: Node | null = channel.getTargetNode();
  if (target === null) return fail("The channel targets no node.");
  const targetId: string | undefined = idByNode.get(target);
  if (targetId === undefined) return fail("The target node is outside the document.");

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

  const key: string = `${targetId} ${path}`;
  if (moved.has(key))
    return fail(`An earlier channel already moves the ${path} of ${targetId}.`);
  const sampler: AnimationSampler | null = channel.getSampler();
  if (sampler === null) return fail("The channel has no sampler.");
  const input: Accessor | null = sampler.getInput();
  if (input === null) return fail("Its sampler has no key times.");
  const times: number[] = clock(input, at, take);
  const output: Accessor | null = sampler.getOutput();
  if (output === null) return fail("Its sampler has no values.");
  const component: number = output.getComponentType();
  const normalized: boolean = output.getNormalized();
  if (
    output.getType() !== ANIMATION_OUTPUTS[path].type ||
    (component === 5126
      ? normalized
      : !normalized || !ANIMATION_OUTPUTS[path].normalized || component < 5120 || component > 5123)
  )
    return fail(`Invalid ${path} output. Expected ${ANIMATION_OUTPUTS[path].type} with compatible components.`);
  const count: number = output.getCount();
  if (count === 0) return fail("Its sampler has no values.");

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
    if (count !== perKeyframeGroup)
      return fail(
        `Its ${path} keys need ${expected} numbers, but ${output.getByteLength() / output.getComponentSize()} are there.`,
      );
  } else if (count % perKeyframeGroup !== 0)
    return fail(
      `Its weights need a multiple of ${perKeyframeGroup} numbers, but ${count} are there.`,
    );

  if (path === "weights") {
    const targets: number | undefined = target.getMesh()?.listPrimitives()[0]?.listTargets().length;
    if (targets && count !== perKeyframeGroup * targets)
      return fail(`Its weights must address all ${targets} morph targets at each key.`);
  }
  const values: number[] | null = accessorValues(output);
  if (values === null) return fail("Its sampler has no values.");
  admitAnimationValues(values, at);
  moved.add(key);
  return {
    channel: { kind: "node", node: targetId, path },
    times,
    values,
    interpolation,
  };
}
