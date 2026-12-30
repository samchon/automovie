import type {
  IAutoMovieEnvironmentOpeningFill,
  IAutoMovieModelPart,
  IAutoMovieModelProducts,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { restExtent } from "../model-runtime/restExtent";
import { prepareCompose } from "../rigid-transforms/rigidTransform";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { scale, subtract } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { ICarrierEdge } from "./ICarrierEdge";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IOpeningLeaf } from "./IOpeningLeaf";
import { aroundBoxes } from "./aroundBoxes";
import { carrierEdge } from "./carrierEdge";
import { leafCovers } from "./leafCovers";
import { openPassage } from "./openPassage";
import { resolveModelControl } from "./resolveModelControl";
import { supportArea } from "./supportArea";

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
  // Resolve authored drive names via the shared control resolver (public / slot-mapped control
  // takes precedence over private joint id).
  const jointIdSet = new Set<string>(joints.keys());
  const resolvedJoints = new Map<string, string>();
  let duplicateTarget = false;
  let unresolvedDrive = false;
  for (const name of named) {
    const targetId: string | undefined = resolveModelControl(model, name, jointIdSet);
    if (targetId === undefined) {
      unresolvedDrive = true;
      continue;
    }
    if (resolvedJoints.has(targetId)) {
      duplicateTarget = true;
      continue;
    }
    resolvedJoints.set(targetId, name);
  }
  if (duplicateTarget) tell("Duplicate or unknown panel drive");
  /** The joints that carry a part, themselves or by one that hangs from them. */
  const laden = new Set<Joint>();
  for (const joint of model.joints) if (joint.parts.length)
    for (let at: Joint | undefined = joint; at && !laden.has(at); at = above(at))
      laden.add(at);
  const selected = new Set<string>();
  for (const joint of model.joints) {
    if (!resolvedJoints.has(joint.id)) continue;
    if (joint.axes.length !== 1)
      tell(`Panel ${joint.id} needs one axis; a leaf with more hangs from one joint for each`);
    else if (!laden.has(joint)) tell(`Panel ${joint.id} moves no part`);
    else selected.add(joint.id);
  }
  if (unresolvedDrive) tell("Missing panel joint");
  /** The nearest named joint that carries what a joint carries. A joint comes after its parent. */
  const leafOf: Map<string, string> = new Map();
  const members: Map<string, string> = new Map();
  for (const { id, parent, parts } of model.joints) {
    const leaf: string | undefined = selected.has(id)
      ? id
      : parent === null
        ? undefined
        : leafOf.get(parent);
    if (leaf === undefined) continue;
    leafOf.set(id, leaf);
    for (const part of parts) members.set(part, leaf);
  }
  /** The parts that each leaf carries itself, and those of the frame under `null`. */
  const owned: Map<string | null, IAutoMovieModelPart[]> = new Map();
  for (const part of model.scene.parts) {
    const leaf: string | null = members.get(part.id) ?? null;
    const row = owned.get(leaf);
    if (row) row.push(part);
    else owned.set(leaf, [part]);
  }
  const { boxOf } = builder;
  const boundedParts = owned.get(null) ?? model.scene.parts;
  const bounds = !boundedParts.length
    ? { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } }
    : boundedParts.length === model.scene.parts.length
      ? builder.extent(model)
      : aroundBoxes(boundedParts.map(boxOf));
  const aperture = fill.aperture === undefined
    ? null
    : openingAperture(model, fill.aperture, bounds);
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
  const covers: IAutoMovieModelProducts.IExtent[] = [];
  const closed: IAutoMovieModelProducts.IExtent[] = [];
  /** Where the leaves and what they hang from stand at rest in the frame of the model. */
  const stands: Map<Joint, IAutoMovieTransform> = new Map();
  const chain = new Set<Joint>();
  for (const id of selected)
    for (let at = joints.get(id); at && !chain.has(at); at = above(at))
      chain.add(at);
  for (const joint of model.joints) if (chain.has(joint)) {
    const parent: Joint | undefined = above(joint);
    stands.set(joint, parent ? compose(stands.get(parent)!, joint.rest) : joint.rest);
  }
  /** How each leaf has moved from its rest, with every leaf that carries it. */
  const moved: Map<string, IAutoMovieTransform> = new Map();
  const movedFromRest: Map<string, boolean> = new Map();
  for (const joint of model.joints) {
    if (!selected.has(joint.id)) continue;
    const channel = joint.axes[0]!;
    // A joint without a stop goes half a turn either way, to where it has turned farthest.
    const [low, high] = channel.range ?? [-180, 180];
    // The pose of the leaf stops there too, and names the value that lies past it.
    const stop = (value: number): number => channel.range
      ? Math.min(high, Math.max(low, value))
      : value - 360 * Math.round(value / 360);
    const driveName: string = resolvedJoints.get(joint.id) ?? joint.id;
    const stateVal: number | undefined =
      state && Object.hasOwn(state, joint.id)
        ? state[joint.id]?.[0]
        : state && Object.hasOwn(state, driveName)
          ? state[driveName]?.[0]
          : undefined;
    const authoredVal: number | undefined =
      fill.values && Object.hasOwn(fill.values, driveName)
        ? fill.values[driveName]
        : undefined;
    const asked: number | undefined = stateVal ?? authoredVal;
    // A leaf is drawn at rest, so how far it has moved counts from its home.
    const home: number = channel.home ?? 0;
    const own = owned.get(joint.id);
    const leaf = aroundBoxes((own ?? carriedBy(joint)).map(boxOf));
    const { translation, rotation } = stands.get(joint)!;
    const axis: IAutoMovieVector3 = rotateVector(rotation, channel.direction);
    const origin = { ...leaf.min, z: (leaf.min.z + leaf.max.z) / 2 };
    const carrier: string | undefined = joint.parent === null
      ? undefined
      : leafOf.get(joint.parent);
    leaves.push({
      id: joint.id,
      carrier: carrier ?? null,
      origin,
      width: leaf.max.x - leaf.min.x,
      height: leaf.max.y - leaf.min.y,
      range: [low - home, high - home],
      axis,
      pivot: channel.unit === "deg" ? subtract(translation, origin) : null,
    });
    if (!clear) continue;
    const delta: number = stop(asked ?? home) - home;
    const leafMoved: boolean =
      delta !== 0 || (carrier !== undefined && movedFromRest.get(carrier) === true);
    movedFromRest.set(joint.id, leafMoved);
    const move: IAutoMovieTransform = leafMoved
      ? moveOf(channel, delta, translation, axis)
      : identity();
    const whole: IAutoMovieTransform =
      carrier === undefined
        ? move
        : leafMoved
          ? compose(moved.get(carrier)!, move)
          : identity();
    moved.set(joint.id, whole);
    for (const part of leafCovers(own ?? [], boxOf)) {
      const restBox = boxOf(part);
      closed.push(restBox);
      covers.push(
        leafMoved
          ? restExtent([
              {
                geometry: part.geometry,
                transform: compose(whole, part.transform ?? identity()),
              },
            ])
          : restBox,
      );
    }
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

  /** The parts that hang from a joint, for a leaf that carries none but by other leaves. */
  function carriedBy(joint: Joint): readonly IAutoMovieModelPart[] {
    const under = new Set<string>([joint.id]);
    const parts = new Set<string>();
    for (const other of model.joints) {
      if (other.parent !== null && under.has(other.parent)) under.add(other.id);
      if (under.has(other.id)) for (const part of other.parts) parts.add(part);
    }
    return model.scene.parts.filter(({ id }) => parts.has(id));
  }

  /** How an axis moves what hangs from it, by a value counted from its rest. */
  function moveOf(
    { unit }: Joint["axes"][number], value: number, translation: IAutoMovieVector3, axis: IAutoMovieVector3,
  ): IAutoMovieTransform {
    const { rotation } = identity();
    return unit === "m"
      ? of(scale(axis, value), rotation)
      : compose(
          of(translation, prepareAxisAngle(axis)(value)),
          of(scale(translation, -1), rotation),
        );
  }
}

/**
 * Read the clear passage of an opening aperture site.
 *
 * An upright site delegates to `carrierEdge`. A lying foot site (`apertureSite`) with a
 * stated positive clear `height` spans across the site's local `+X` by its width and up by
 * `height`, with the middle of its foot at the site's origin (independent of frame box depth).
 */
function openingAperture(
  model: IEnvironmentInput.IModel,
  id: string,
  bounds: IAutoMovieModelProducts.IExtent,
): ICarrierEdge | null {
  const site = model.scene.affordances?.find((one) => one.id === id);
  const area = site && supportArea(site);
  if (!area) return null;
  const normal: IAutoMovieVector3 = rotateVector(area.frame.rotation, { x: 0, y: 1, z: 0 });
  if (Math.abs(normal.y) < Math.SQRT1_2) return carrierEdge(model, id, bounds);
  const clearHeight: number | undefined = site.height;
  if (clearHeight === undefined || !(clearHeight > 0) || clearHeight === Infinity) {
    return null;
  }
  const xs: number[] = area.outline.map(({ x }) => x);
  const zs: number[] = area.outline.map(({ z }) => z);
  const minX: number = Math.min(...xs);
  const maxX: number = Math.max(...xs);
  const minZ: number = Math.min(...zs);
  const maxZ: number = Math.max(...zs);
  const width: number = maxX - minX;
  if (!(width > 0) || width === Infinity) return null;
  const middle: IAutoMovieVector3 = {
    x: (minX + maxX) / 2,
    y: 0,
    z: (minZ + maxZ) / 2,
  };
  return {
    frame: prepareCompose(area.frame)({ position: middle, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
    width,
    height: clearHeight,
  };
}
