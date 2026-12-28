import type {
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { scale, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IOpeningLeaf } from "./IOpeningLeaf";
import { carrierEdge } from "./carrierEdge";
import { leafCovers } from "./leafCovers";
import { openPassage } from "./openPassage";

/**
 * Measure what fills an opening. `clear` is the passage that the model states, across
 * at `x` about `z` and up to `y`, and `passage` what its leaves leave of it as they
 * stand, or `null` for nothing.
 *
 * A leaf rides on the leaf that its joint hangs from, as in a folding door, and a joint
 * that is not named, such as that of a handle, stays at rest on the leaf that carries it.
 *
 * @param at Where the opening declares its fill.
 * @param posed The model as it stands there, whose joints have followed each other.
 */
export function openingFill(
  builder: IEnvironmentBuilder, entry: string, fill: IAutoMovieEnvironmentOpeningFill,
  at: readonly (string | number)[], posed?: (
    model: IEnvironmentInput.IModel,
  ) => IEnvironmentInput.IModel | undefined,
): {
  width: number; height: number; clear: IAutoMovieVector3 | null;
  model?: IEnvironmentInput.IModel; leaves: IOpeningLeaf[]; passage: IAutoMovieVector3 | null;
} {
  type Joint = IEnvironmentInput.IModel["joints"][number];
  if (fill.type === "void") {
    const clear: IAutoMovieVector3 = { x: fill.width, y: fill.height, z: 0 };
    return {
      width: fill.width,
      height: fill.height,
      clear,
      passage: clear,
      leaves: [],
    };
  }
  const model = builder.lookup(entry, fill.model);
  const state = posed?.(model)?.state;
  const tell = (reason: string): void => builder.report(
    new EnvironmentFault(at, reason),
  );
  const named = new Set(fill.joints);
  if (
    named.size !== (fill.joints?.length ??
    0) ||
    Object.keys(fill.values ?? {}).some((
    id,
  ) => !named.has(id))
  )
    tell("Duplicate or unknown panel drive");
  const joints: ReadonlyMap<string, Joint> = new Map(
    model.joints.map((joint) => [joint.id, joint]),
  );
  const riding = (joint: Joint): string[] => model.joints.flatMap((other) => {
    for (let at: Joint | undefined = other; at; at = above(at))
      if (at === joint) return [...other.parts];
    return [];
  });
  const selected = new Set<string>();
  for (const joint of model.joints) {
    if (!named.delete(joint.id)) continue;
    if (joint.axes.length !== 1)
      tell(`Panel ${joint.id} needs one axis; a leaf with more hangs from one joint for each`);
    else if (!riding(joint).length) tell(`Panel ${joint.id} moves no part`);
    else selected.add(joint.id);
  }
  if (named.size) tell("Missing panel joint");
  /** The joint of the leaf that carries a part. */
  const members: Map<string, string> = new Map();
  for (const joint of model.joints) {
    const leaf: Joint | undefined = leafOf(joint);
    if (leaf) for (const part of joint.parts) members.set(part, leaf.id);
  }
  const frameParts = model.scene.parts.filter((p) => !members.has(p.id));
  const boundedParts = frameParts.length ? frameParts : model.scene.parts;
  const bounds = boundedParts.length
    ? restExtent(boundedParts)
    : { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } };
  const aperture = fill.aperture === undefined
    ? null
    : carrierEdge(model, fill.aperture, bounds);
  const width: number = boundedParts.length
    ? bounds.max.x - bounds.min.x
    : (aperture?.width ?? 0);
  const height: number = boundedParts.length
    ? bounds.max.y - bounds.min.y
    : (aperture?.height ?? 0);
  if (fill.aperture !== undefined && !aperture?.height)
    tell("Missing or unmeasured aperture");
  const clear = aperture?.height
    ? { x: aperture.width, y: aperture.height, z: aperture.frame.position.x }
    : null;
  if (!selected.size)
    return { width, height, clear, model, leaves: [], passage: clear };
  const leaves: IOpeningLeaf[] = [];
  const covers: ReturnType<typeof leafCovers> = [];
  const closed: ReturnType<typeof leafCovers> = [];
  const values: Map<string, number> = new Map();
  for (const joint of model.joints) {
    if (!selected.has(joint.id)) continue;
    const channel = joint.axes[0]!;
    // A joint without a stop goes half a turn either way, to where it has turned farthest.
    const [low, high] = channel.range ?? [-180, 180];
    // The pose of the leaf stops there too, and names the value that lies past it.
    const stop = (value: number): number => channel.range
      ? Math.min(high, Math.max(low, value))
      : value - 360 * Math.round(value / 360);
    const asked: number | undefined = state?.[joint.id]?.[0] ??
      fill.values?.[joint.id];
    // A leaf is drawn at rest, so how far it has moved counts from its home.
    const home: number = channel.home ?? 0;
    values.set(joint.id, stop(asked ?? home) - home);
    const own = model.scene.parts.filter(
      (part) => members.get(part.id) === joint.id,
    );
    const carried = riding(joint);
    const leaf = restExtent(
      own.length
        ? own
        : model.scene.parts.filter((part) => carried.includes(part.id)),
    );
    const { axis, translation } = hinge(joint);
    const origin = { ...leaf.min, z: (leaf.min.z + leaf.max.z) / 2 };
    const carrier: Joint | undefined = above(joint) && leafOf(above(joint)!);
    leaves.push({
      id: joint.id,
      carrier: carrier?.id ?? null,
      origin,
      width: leaf.max.x - leaf.min.x,
      height: leaf.max.y - leaf.min.y,
      range: [low - home, high - home],
      axis,
      pivot: channel.unit === "deg" ? subtract(translation, origin) : null,
    });
  }
  if (clear) for (const id of selected) {
    const parts = model.scene.parts.filter(
      (part) => members.get(part.id) === id,
    );
    if (!parts.length) continue;
    covers.push(...leafCovers(parts, moved(joints.get(id)!)));
    closed.push(...leafCovers(parts, identity()));
  }

  return {
    width,
    height,
    clear,
    model,
    leaves,
    passage: clear && openPassage(clear, covers, closed),
  };

  function above(joint: Joint): Joint | undefined {
    return joint.parent === null ? undefined : joints.get(joint.parent);
  }

  /** The nearest named joint that carries what a joint carries. */
  function leafOf(joint: Joint): Joint | undefined {
    for (let at: Joint | undefined = joint; at; at = above(at))
      if (selected.has(at.id)) return at;
    return undefined;
  }

  /** Where a joint stands at rest in the frame of the model, with its axis there. */
  function hinge(
    joint: Joint,
  ): { translation: IAutoMovieVector3; axis: IAutoMovieVector3 } {
    let rest: IAutoMovieTransform = joint.rest;
    for (let at = above(joint); at; at = above(at))
      rest = compose(at.rest, rest);
    return {
      translation: rest.translation,
      axis: rotateVector(rest.rotation, joint.axes[0]!.direction),
    };
  }

  /** How a leaf has moved from its rest, with every leaf that carries it. */
  function moved(joint: Joint): IAutoMovieTransform {
    const { translation, axis } = hinge(joint);
    const { rotation } = identity();
    const value: number = values.get(joint.id)!;
    const own: IAutoMovieTransform = joint.axes[0]!.unit === "m"
      ? of(scale(axis, value), rotation)
      : compose(
          of(translation, prepareAxisAngle(axis)(value)),
          of(scale(translation, -1), rotation),
        );
    const next: Joint | undefined = above(joint);
    const carrier: Joint | undefined = next && leafOf(next);
    return carrier ? compose(moved(carrier), own) : own;
  }
}
