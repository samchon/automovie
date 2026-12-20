import type {
  AutoMovieModelMaterial, IAutoMovieCompilerQueryContext, IAutoMovieEnvironment, IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentEntry, IAutoMovieEnvironmentModelSource, IAutoMovieEnvironmentObject,
  IAutoMovieModel, IAutoMoviePhysicalShape, IAutoMoviePropSpec, IAutoMovieRigidTransform,
  IAutoMovieTransform, IAutoMovieWorldBounds,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { detachModelData } from "../model-runtime/detachModelData";
import { restExtent } from "../model-runtime/restExtent";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentLights } from "./environmentLights";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { environmentPassage } from "./environmentPassage";
import { environmentShape } from "./environmentShape";
import { groundShape } from "./groundShape";
import { terrainPatches } from "./terrainPatches";

// SDFormat FrameSemantics.cc:1745-1783. Resolve dependencies first, then
// project in declaration order. Keep literal path tuples for every lookup.
export function environmentLayout(
  { source, scope, models }: IEnvironmentInput, digest: (value: unknown) => string,
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  const entries: Map<string, IAutoMovieEnvironmentEntry> = new Map();
  const pending: Set<string> = new Set();
  const frames: Map<string, Frame> = new Map();
  const names: Map<string, IAutoMovieEnvironmentAnchor[]> = new Map();
  const prepared: Map<string, ReturnType<typeof terrainPatches>> = new Map();
  const placements: IAutoMovieEnvironment.IPlacement[] = [];
  const spaces: IAutoMovieEnvironment.ISpace[] = [];
  const state: IEnvironmentState = {
    layout: { id: source.id, scope, placements, spaces, key: "" }, anchors: [], patches: [], collisions: [],
    lights: [], sets: [], drawings: [], instances: [], props: [], fixtures: new Map(), tracks: new Map(),
    portals: [], links: [], buildings: [], mounts: [], clearances: [],
  };
  const root: Frame = source.frame ?? environmentFrame();
  const builder: IEnvironmentBuilder = { state, qualify, anchor, publish, lookup, space, built, place };
  check(root);
  for (const data of source.entries) {
    if (!data.id || entries.has(data.id)) throw new RangeError(`Duplicate environment entry ${data.id}`);
    entries.set(data.id, detachModelData<IAutoMovieEnvironmentEntry>(data));
  }
  for (const id of entries.keys()) resolve(id);
  for (const [id, entry] of entries) {
    const path: Path = [id];
    const frame: Frame = anchor(path);
    const owner: string = qualify(path);
    const body = entry.content;
    switch (body.type) {
      case "object": {
        const model = lookup(id, body.model);
        place(path, frame, model, body.prop);
        if (body.space) {
          const spaceId: string = owner + "/" + body.space.id;
          const patches = body.space.surfaces.map((surface) =>
            environmentPatch(owner, spaceId, surface, frame, body.space!.walkable.includes(surface.id)));
          space(spaceId, [id, body.space.id], patches);
        }
        break;
      }
      case "terrain": {
        const terrain = prepared.get(id)!;
        space(owner, path, terrain.patches);
        const box = state.collisions.find((s) => s.entryId === owner && s.partId === null)?.bounds ?? null;
        placements.push({ id: owner, entryId: id, frame, path, iterations: [], model: null, formKey: digest(terrain.patches),
          bounds: box, anchored: true, anchoredParts: [] });
        break;
      }
      case "mass": {
        if (!(body.height > 0)) throw new EnvironmentFault(["entries", id, "content", "height"], "Expected positive height");
        const { scene, shapes } = environmentMass(qualify([id, "facade"]), body);
        built([id, "facade"], frame, scene, shapes, body.finish.material);
        break;
      }
      case "passage": environmentPassage(builder, id, body); break;
      case "light": break;
      default: throw new RangeError(`Unresolved ${body.type} in ${id}`);
    }
    state.anchors.push(...names.get(id)!);
  }
  environmentLights(source, state);
  return { ...state, layout: { ...state.layout, key: digest({
    id: source.id, scope, placements: placements.map(({ model, ...rest }) => ({ ...rest, model: model?.key })),
    spaces, anchors: state.anchors, collisions: state.collisions, lights: state.lights, sets: state.sets,
    portals: state.portals, links: state.links, fixtures: state.fixtures, tracks: state.tracks,
  }) } };

  function qualify(path: Path): string {
    return [source.id, ...path].map((s: string): string => s.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
  }

  function check(frame: Frame): void {
    const { x, y, z, w } = frame.rotation;
    if (!(Math.abs(Math.hypot(x, y, z, w) - 1) <= 32 * Number.EPSILON))
      throw new RangeError("Expected a unit rotation");
  }

  function lookup(id: string, ref: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>): IEnvironmentInput.IModel {
    const model = models.get(JSON.stringify([id, ref.id, ref.type === "reference" ? ref.scope : null]));
    if (!model) throw new RangeError(`Missing placed model ${ref.id}`);
    return model;
  }

  function anchor(path: Path): Frame {
    if (!frames.has(JSON.stringify(path))) resolve(path[0]);
    const found = frames.get(JSON.stringify(path));
    if (!found) throw new RangeError(`Unknown anchor ${JSON.stringify(path)}`);
    return found;
  }

  function publish(path: Path, frame: Frame): void {
    check(frame);
    const key: string = JSON.stringify(path);
    if (frames.has(key)) throw new RangeError(`Duplicate anchor ${key}`);
    frames.set(key, frame);
    names.get(path[0])!.push({ path, frame });
  }

  function resolve(id: string): void {
    if (pending.has(id)) throw new RangeError(`Cyclic placement at ${id}`);
    if (names.has(id)) return;
    const entry = entries.get(id);
    if (!entry) throw new RangeError(`Missing entry ${id}`);
    pending.add(id);
    names.set(id, []);
    const body = entry.content;
    const local: Map<string, Frame> = new Map();
    if (body.type === "passage") {
      const start = anchor(body.from);
      const end = anchor(body.to);
      const angle: number = Math.atan2(end.position.x - start.position.x, end.position.z - start.position.z);
      publish([id], environmentFrame(start.position, angle * 180 / Math.PI));
      publish([id, "from"], start);
      publish([id, "to"], end);
      pending.delete(id);
      return;
    }
    if (body.type === "object") {
      const model = lookup(id, body.model);
      const joints: Map<string, Frame> = new Map();
      for (const joint of model.joints) {
        const own: Frame = { position: joint.rest.translation, rotation: joint.rest.rotation };
        const value: Frame = joint.parent ? prepareCompose(joints.get(joint.parent)!)(own) : own;
        joints.set(joint.id, value);
        local.set(joint.id, value);
      }
      for (const a of model.scene.affordances ?? []) local.set(a.id, { position: a.frame.translation, rotation: a.frame.rotation });
      for (const [key, value] of Object.entries(body.anchors ?? {})) {
        check(value);
        local.set(key, value);
      }
    }
    const request = entry.place;
    const parent: Frame = request?.on ? anchor(request.on) : root;
    const offset: Frame = { position: request?.offset ?? environmentFrame().position,
      rotation: request?.turn ?? environmentFrame().rotation };
    check(offset);
    let frame: Frame = prepareCompose(parent)(offset);
    if (request?.by) {
      const own = local.get(request.by[0]);
      if (!own || request.by.length !== 1) throw new RangeError(`Missing local anchor on ${id}`);
      frame = prepareCompose(frame)(inverse(own));
    }
    publish([id], frame);
    const world = prepareCompose(frame);
    for (const [name, value] of local) publish([id, name], world(value));
    if (body.type === "terrain") {
      const terrain = terrainPatches(qualify([id]), id, body, frame, source.seed, anchor);
      prepared.set(id, terrain);
      for (const item of terrain.anchors) publish(item.path, item.frame);
    }
    pending.delete(id);
  }

  function space(id: string, path: Path, patches: IEnvironmentState.IPatch[]): void {
    const surfaces: string[] = patches.map((p) => p.support.surfaceId);
    if (spaces.some((s) => s.id === id) || new Set(surfaces).size !== surfaces.length)
      throw new RangeError(`Duplicate space or surface in ${id}`);
    spaces.push({ id, path, surfaces });
    state.patches.push(...patches);
    for (const patch of patches) state.collisions.push(groundShape(patch, digest));
  }

  function place(
    path: Path, frame: Frame, model: IEnvironmentInput.IModel, prop?: IAutoMovieEnvironmentObject["prop"],
    iterations: readonly number[] = [],
  ): void {
    const id: string = qualify(path);
    const anchored: boolean = !prop;
    const fixed: readonly string[] = anchored ? model.fixed : [];
    const transform: IAutoMovieTransform = of(frame.position, frame.rotation);
    const bounds: IAutoMovieWorldBounds | null = model.scene.parts.length
      ? placedExtent(restExtent(model.scene.parts), transform) : null;
    placements.push({ id, entryId: path[0], path, iterations, frame, model: model.publication,
      formKey: model.publication.key, bounds, anchored, anchoredParts: fixed });
    for (const [part, shapes] of Object.entries(model.solids))
      for (const [index, shape] of shapes.entries())
        state.collisions.push(environmentShape(id, part, index, frame, shape, fixed.includes(part),
          model.publication.model.surfaces[part] ?? model.publication.model.material));
    state.drawings.push({ placement: id, model: model.scene });
    if (prop) {
      const spec: IAutoMoviePropSpec = { ...prop, node: id, model: model.scene };
      state.props.push(spec);
    }
  }

  function built(
    path: Path, frame: Frame, scene: IAutoMovieModel, shapes: readonly IAutoMoviePhysicalShape[],
    material?: AutoMovieModelMaterial,
  ): void {
    const id: string = qualify(path);
    const bounds: IAutoMovieWorldBounds = placedExtent(restExtent(scene.parts), of(frame.position, frame.rotation));
    placements.push({ id, entryId: path[0], path, iterations: [], frame, model: null, formKey: digest(scene),
      bounds, anchored: true, anchoredParts: scene.parts.map((part) => part.id) });
    for (const shape of shapes) state.collisions.push(environmentShape(id, shape.id, 0, frame, shape, true, material ?? null));
    state.drawings.push({ placement: id, model: scene });
  }
}
