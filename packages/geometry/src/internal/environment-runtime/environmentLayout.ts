import type {
  AutoMovieModelMaterial, IAutoMovieCompilerQueryContext, IAutoMovieEnvironment, IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentEntry, IAutoMovieEnvironmentModelSource, IAutoMovieEnvironmentObject,
  IAutoMovieModel, IAutoMoviePhysicalShape, IAutoMoviePropSpec, IAutoMovieRigidTransform,
  IAutoMovieTransform, IAutoMovieWorldBounds,
} from "@automovie/interface";

import { placedExtent } from "../family/placedExtent";
import { detachModelData } from "../model-runtime/detachModelData";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import { buildingRecord } from "./buildingRecord";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFrame } from "./environmentFrame";
import { environmentBuilding } from "./environmentBuilding";
import { environmentFurnishing } from "./environmentFurnishing";
import { environmentLift } from "./environmentLift";
import { environmentRide } from "./environmentRide";
import { environmentOutline } from "./environmentOutline";
import { environmentLights } from "./environmentLights";
import { environmentMass } from "./environmentMass";
import { environmentPatch } from "./environmentPatch";
import { environmentPassage } from "./environmentPassage";
import { environmentProps } from "./environmentProps";
import { environmentShape } from "./environmentShape";
import { groundShape } from "./groundShape";
import { placedModelPath } from "./placedModelPath";
import { terrainPatches } from "./terrainPatches";
import { terrainPlantings } from "./terrainPlantings";

// SDFormat eb8f9aad src/FrameSemantics.cc:1745-1783, test/integration/frame.cc:504-528.
// Resolve dependencies first, then
// project in declaration order. Keep literal path tuples for every lookup.
export function environmentLayout(
  { source, scope, models, unavailable }: IEnvironmentInput, digest: (value: unknown) => string,
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  const entries: Map<string, IAutoMovieEnvironmentEntry> = new Map();
  const pending: Set<string> = new Set();
  const failures = new Map<string, Error>();
  const emitters = new Map<string, () => void>();
  const frames: IPathTree<string, Frame> = { next: new Map() };
  const names: Map<string, IAutoMovieEnvironmentAnchor[]> = new Map();
  const prepared: Map<string, ReturnType<typeof terrainPatches>> = new Map();
  const placements: IAutoMovieEnvironment.IPlacement[] = [];
  const spaces: IAutoMovieEnvironment.ISpace[] = [];
  const state: IEnvironmentState = {
    layout: { id: source.id, scope, placements, spaces, key: "" }, anchors: [], patches: [], collisions: [],
    lights: [], sets: [], drawings: [], terrain: [], instances: [], props: [], fixtures: { next: new Map() }, tracks: { next: new Map() },
    portals: [], links: [], buildings: [], rooms: [], mounts: [], sweeps: { panels: [], obstacles: [] },
  };
  const root: Frame = source.frame ?? environmentFrame();
  const siteFrames = new Map<IEnvironmentInput.IModel, Map<string, Frame>>();
  const builder: IEnvironmentBuilder = { state, qualify, anchor, publish, lookup, space, built, place, sites, modelSites,
    rooms: new Map(), landings: new Map(), footprints: new Map() };
  check(root);
  for (const id of unavailable ?? [])
    failures.set(id, new EnvironmentFault(["entries", id, "content"], "Unavailable model dependency"));
  for (const data of source.entries) {
    if (!data.id.trim() || entries.has(data.id)) {
      failures.set(data.id, new EnvironmentFault(["entries", data.id], "Missing or duplicate entry id"));
      continue;
    }
    entries.set(data.id, detachModelData<IAutoMovieEnvironmentEntry>(data));
  }
  for (const id of entries.keys()) {
    try { resolve(id); }
    catch (error) { if (!(error instanceof Error)) throw error; }
  }
  for (const [id, entry] of entries) {
    if (failures.has(id)) continue;
    try { emit(id, entry); }
    catch (error) { failures.set(id, located(id, error)); }
  }
  const errors = [...new Set(source.entries.map(({ id }) => failures.get(id)).filter((e): e is Error => !!e))];
  if (errors.length) throw new AggregateError(errors.flatMap((e) => e instanceof AggregateError ? e.errors : [e]));
  if (state.props.length) environmentProps(state);
  environmentLights(source, state);
  return { ...state, layout: { ...state.layout, key: digest({
    id: source.id, scope, placements: placements.map(({ model, ...rest }) => ({ ...rest, model: model?.key })),
    spaces, anchors: state.anchors, collisions: state.collisions, lights: state.lights, sets: state.sets,
    portals: state.portals, links: state.links, fixtures: state.fixtures, tracks: state.tracks,
    instances: state.instances.map(({ prototypes, ...set }) => ({ ...set,
      prototypes: prototypes.map(({ id, model }) => ({ id, key: model.key })) })),
    props: state.props, mounts: state.mounts, buildings: state.buildings,
  }) } };

  function located(id: string, error: unknown): Error {
    if (!(error instanceof Error)) throw error;
    return error instanceof EnvironmentFault || error instanceof AggregateError ? error :
      new EnvironmentFault(["entries", id, "content"], error.message);
  }

  function emit(id: string, entry: IAutoMovieEnvironmentEntry): void {
    const path: Path = [id];
    const frame: Frame = anchor(path);
    const owner: string = qualify(path);
    const body = entry.content;
    switch (body.type) {
      case "object": {
        const model = lookup(id, body.model);
        place(path, frame, model, body.prop);
        if (body.space) {
          const spaceId: string = qualify([id, body.space.id]);
          if (body.space.walkable.some((key) => !body.space!.surfaces.some((s) => s.id === key)))
            throw new RangeError("Unresolved walkable surface");
          const patches = body.space.surfaces.map((surface) =>
            environmentPatch(owner, spaceId, surface, frame, body.space!.walkable.includes(surface.id)));
          space(spaceId, [id, body.space.id], patches);
        }
        break;
      }
      case "terrain": {
        const terrain = prepared.get(id)!;
        terrain.emit();
        if (body.plantings?.length) terrainPlantings(builder, id, frame, terrain.parcel, body.plantings,
          terrain.drawing, terrain.exclusions, terrain.ground);
        space(owner, path, terrain.patches);
        const box = state.collisions.find((s) => s.entryId === owner && s.partId === null)?.bounds ?? null;
        placements.push({ id: owner, entryId: id, frame, path, iterations: [], model: null, formKey: digest(terrain.drawing),
          bounds: box, anchored: true, anchoredParts: [] });
        break;
      }
      case "mass": {
        if (body.height <= 0) throw new EnvironmentFault(["entries", id, "content", "height"], "Expected positive height");
        const { scene, shapes } = environmentMass(qualify([id, "facade"]), body);
        built([id, "facade"], frame, scene, shapes, body.finish.material);
        const record = buildingRecord(owner);
        record.models.push(scene);
        record.elements.push({ id: "facade", kind: "facade", space: null, model: scene.id,
          parent: owner, transform: of(frame.position, frame.rotation) });
        state.buildings.push(record);
        break;
      }
      case "passage": environmentPassage(builder, id, body); break;
      case "lift":
      case "ride":
      case "furnishing":
      case "building": emitters.get(id)!(); break;
      case "light": break;
    }
    state.anchors.push(...names.get(id)!);
  }

  function qualify(path: Path): string {
    return [source.id, ...path].map((s: string): string => s.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
  }

  function check(frame: Frame): void {
    const { x, y, z, w } = frame.rotation;
    if (!(Math.abs(Math.hypot(x, y, z, w) - 1) <= 32 * Number.EPSILON))
      throw new RangeError("Expected a unit rotation");
  }

  function lookup(id: string, ref: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>): IEnvironmentInput.IModel {
    const model = pathValue(models, placedModelPath(id, ref));
    if (!model) throw new RangeError(`Missing placed model ${ref.id}`);
    return model;
  }

  function anchor(path: Path): Frame {
    const failed = failures.get(path[0]);
    if (failed) throw failed;
    let found = pathValue(frames, path);
    if (!found) {
      resolve(path[0]);
      found = pathValue(frames, path);
    }
    if (!found) {
      const caller = [...pending].at(-1)!;
      throw new EnvironmentFault(["entries", caller, "place", "on"], "Unknown anchor " + JSON.stringify(path),
        { kind: "alternatives", values: (names.get(path[0]) ?? []).map((a) => a.path.join("/")) });
    }
    return found;
  }

  function publish(path: Path, frame: Frame): void {
    check(frame);
    const node = pathNode(frames, path);
    if (node.value) throw new RangeError(`Duplicate anchor ${JSON.stringify(path)}`);
    node.value = frame;
    names.get(path[0])!.push({ path, frame });
  }

  function resolve(id: string): void {
    const failed = failures.get(id);
    if (failed) throw failed;
    if (pending.has(id)) throw new EnvironmentFault(["entries", [...pending].at(-1)!, "place", "on"],
      "Entries wait for each other: " + [...pending, id].join(" -> "));
    if (names.has(id)) return;
    const entry = entries.get(id);
    if (!entry) throw new RangeError(`Missing entry ${id}`);
    pending.add(id);
    names.set(id, []);
    try { draft(id, entry); }
    catch (error) {
      const failure = located(id, error);
      failures.set(id, failure);
      throw failure;
    } finally { pending.delete(id); }
  }

  function draft(id: string, entry: IAutoMovieEnvironmentEntry): void {
    const body = entry.content;
    const local: Map<string, Frame> = new Map();
    if (body.type === "passage") {
      const start = anchor(body.from);
      const end = anchor(body.to);
      const angle: number = Math.atan2(end.position.x - start.position.x, end.position.z - start.position.z);
      publish([id], environmentFrame(start.position, angle * 180 / Math.PI));
      publish([id, "from"], start);
      publish([id, "to"], end);
      return;
    }
    if (body.type === "object") {
      const model = lookup(id, body.model);
      for (const [key, value] of modelSites(model)) local.set(key, value);
      for (const [key, value] of Object.entries(body.anchors ?? {})) {
        try { check(value); }
        catch { throw new EnvironmentFault(["entries", id, "content", "anchors", key], "Expected a unit rotation"); }
        local.set(key, value);
      }
    }
    const request = entry.place;
    if (body.type === "lift" && request?.by) for (const stop of body.stops)
      if (stop.at.type === "local") local.set(stop.id, environmentFrame({ x: 0, y: stop.at.height, z: 0 }));
    let room: Path | undefined;
    if (body.type === "furnishing" && body.room.type === "room") {
      if (request) throw new RangeError("A furnished building room already fixes the frame");
      const matches: Path[] = [];
      for (const item of entries.values()) if (item.content.type === "building")
        for (const level of item.content.levels) for (const target of level.rooms) {
          const key: Path = [item.id, level.id, target.id];
          if (key.join("/") === body.room.room) matches.push(key);
        }
      if (matches.length !== 1) throw new RangeError("Name one building room");
      room = matches[0];
    }
    const parent: Frame = room ? anchor(room) : request?.on ? anchor(request.on) : root;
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
    if (body.type === "object") for (const [name, value] of local) publish([id, name], world(value));
    if (body.type === "lift") emitters.set(id, environmentLift(builder, id, body, frame));
    if (body.type === "ride") emitters.set(id, environmentRide(builder, id, body, frame));
    if (body.type === "building") emitters.set(id, environmentBuilding(builder, id, body, frame));
    if (body.type === "furnishing") emitters.set(id, environmentFurnishing(builder, id, body, frame,
      room ? builder.rooms.get(qualify(room)) : undefined));
    if (body.type === "mass") builder.footprints.set(id, [environmentOutline(body.outline, frame).boundary]);
    if (body.type === "terrain") {
      const owner = qualify([id]);
      const terrain = terrainPatches(owner, id, body, frame, source.seed, builder);
      prepared.set(id, terrain);
      builder.landings.set(owner, owner);
      for (const item of terrain.anchors) {
        builder.landings.set(qualify(item.path), owner);
        publish(item.path, item.frame);
      }
    }
  }

  function modelSites(model: IEnvironmentInput.IModel): Map<string, Frame> {
    const known = siteFrames.get(model);
    if (known) return known;
    const joints = new Map<string, Frame>();
    for (const joint of model.joints) {
      const own: Frame = { position: joint.rest.translation, rotation: joint.rest.rotation };
      joints.set(joint.id, joint.parent ? prepareCompose(joints.get(joint.parent)!)(own) : own);
    }
    for (const site of model.scene.affordances ?? [])
      joints.set(site.id, { position: site.frame.translation, rotation: site.frame.rotation });
    siteFrames.set(model, joints);
    return joints;
  }

  function sites(path: Path, frame: Frame, model: IEnvironmentInput.IModel): void {
    const world = prepareCompose(frame);
    for (const [name, value] of modelSites(model)) publish([...path, name], world(value));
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
    iterations: readonly number[] = [], moving: boolean = false,
  ): void {
    const id: string = qualify(path);
    const anchored: boolean = !prop && !moving;
    const fixed: readonly string[] = anchored ? model.fixed : [];
    const transform: IAutoMovieTransform = of(frame.position, frame.rotation);
    const extent = model.scene.parts.length ? restExtent(model.scene.parts) : null;
    const bounds: IAutoMovieWorldBounds | null = extent ? placedExtent(extent, transform) : null;
    const type = entries.get(path[0])!.content.type;
    if (extent && bounds && (type === "object" || type === "furnishing")) {
      const { min, max } = extent;
      const center = { x: min.x / 2 + max.x / 2, y: min.y / 2 + max.y / 2, z: min.z / 2 + max.z / 2 };
      state.sweeps.obstacles.push({ node: id, bounds, box: { id, material: model.scene.id, kind: "box",
        transform: prepareCompose(frame)(environmentFrame(center)),
        halfExtents: { x: (max.x - min.x) / 2, y: (max.y - min.y) / 2, z: (max.z - min.z) / 2 } } });
    }
    placements.push({ id, entryId: path[0], path, iterations, frame, model: model.publication,
      formKey: model.publication.key, bounds, anchored, anchoredParts: fixed });
    for (const [part, shapes] of Object.entries(model.solids))
      for (const [index, shape] of shapes.entries())
        state.collisions.push(environmentShape(id, part, index, frame, shape, fixed.includes(part),
          model.publication.model.surfaces[part] ?? model.publication.model.material));
    const scene = prop ? { ...model.scene, id } : model.scene;
    state.drawings.push({ placement: id, model: scene });
    if (prop) {
      const spec: IAutoMoviePropSpec = { ...prop, node: id, model: scene };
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
