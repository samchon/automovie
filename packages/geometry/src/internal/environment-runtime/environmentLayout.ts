import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieModel,
  IAutoMoviePhysicalShape,
  IAutoMoviePropSpec,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placedExtent } from "../family/placedExtent";
import { detachModelData } from "../model-runtime/detachModelData";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { buildingRecord } from "./buildingRecord";
import { environmentBuilding } from "./environmentBuilding";
import { environmentCarrier } from "./environmentCarrier";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentFurnishing } from "./environmentFurnishing";
import { environmentLights } from "./environmentLights";
import { environmentMass } from "./environmentMass";
import { environmentOutline } from "./environmentOutline";
import { environmentPassage } from "./environmentPassage";
import { environmentPatch } from "./environmentPatch";
import { environmentProps } from "./environmentProps";
import { environmentShape } from "./environmentShape";
import { groundShape } from "./groundShape";
import { placedModelPath } from "./placedModelPath";
import { readCarrier } from "./readCarrier";
import { terrainPatches } from "./terrainPatches";
import { terrainPlantings } from "./terrainPlantings";

// SDFormat eb8f9aad src/FrameSemantics.cc:1745-1783, test/integration/frame.cc:504-528.
// Resolve dependencies first, then
// project in declaration order. Keep literal path tuples for every lookup.
/**
 * Lay an environment out as declared. What cannot be laid out is left out alone, and
 * what does not work out stands as stated; `tell` hears of both.
 *
 * @param broken Indices of the entries that hold no number to place them by, which are
 *   told already.
 */
export function environmentLayout(
  { source, scope, models, unavailable }: IEnvironmentInput, digest: (
    value: unknown,
  ) => string,
  tell: (fault: EnvironmentFault) => void, broken: ReadonlySet<number> = new Set(),
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  const entries: Map<string, IAutoMovieEnvironmentEntry> = new Map();
  const pending: Set<string> = new Set();
  /** Why each entry that is left out is. */
  const failures = new Map<string, EnvironmentFault>();
  const emitters = new Map<string, () => void>();
  const frames: IPathTree<string, Frame> = { next: new Map() };
  const names: Map<string, IAutoMovieEnvironmentAnchor[]> = new Map();
  const prepared: Map<string, ReturnType<typeof terrainPatches>> = new Map();
  const placements: IAutoMovieEnvironment.IPlacement[] = [];
  const spaces: IAutoMovieEnvironment.ISpace[] = [];
  const state: IEnvironmentState = {
    layout: { id: source.id, scope, placements, spaces, key: "" },
    anchors: [],
    patches: [],
    collisions: [],
    lights: [],
    sets: [],
    drawings: [],
    terrain: [],
    instances: [],
    props: [],
    fixtures: { next: new Map() },
    tracks: { next: new Map() },
    portals: [],
    links: [],
    buildings: [],
    rooms: [],
    mounts: [],
    sweeps: { panels: [], obstacles: [] },
  };
  const root: Frame = unit(source.frame ?? environmentFrame(), [
    "frame",
    "rotation",
  ]);
  const siteFrames = new Map<IEnvironmentInput.IModel, Map<string, Frame>>();
  const builder: IEnvironmentBuilder = {
    state,
    qualify,
    anchor,
    publish,
    lookup,
    space,
    built,
    place,
    sites,
    modelSites,
    rooms: new Map(),
    landings: new Map(),
    footprints: new Map(),
    report,
    attempt,
  };
  for (const [index, data] of source.entries.entries()) {
    if (entries.has(data.id) || !data.id.trim()) {
      report(
        new EnvironmentFault(
          ["entries", data.id],
          "Missing or duplicate entry id",
        ),
      );
      continue;
    }
    if (broken.has(index)) {
      failures.set(
        data.id,
        new EnvironmentFault(
          ["entries", data.id],
          "A scalar of it is not finite",
          undefined,
          undefined,
          undefined,
          undefined,
          true,
        ),
      );
      continue;
    }
    // A broken entry of the same name gives way to this one.
    failures.delete(data.id);
    entries.set(data.id, detachModelData<IAutoMovieEnvironmentEntry>(data));
  }
  for (const id of entries.keys()) resolve(id);
  for (const [id, entry] of entries) {
    if (failures.has(id)) continue;
    attempt(["entries", id, "content"], () => emit(id, entry));
    state.anchors.push(...names.get(id)!);
  }
  if (state.props.length)
    attempt(["entries"], () => environmentProps(state, report));
  environmentLights(source, state, report);
  return {
    ...state,
    layout: {
      ...state.layout,
      key: digest({
        id: source.id,
        scope,
        placements: placements.map(({ model, ...rest }) => ({
          ...rest,
          model: model?.key,
        })),
        spaces,
        anchors: state.anchors,
        collisions: state.collisions,
        lights: state.lights,
        sets: state.sets,
        portals: state.portals,
        links: state.links,
        fixtures: state.fixtures,
        tracks: state.tracks,
        instances: state.instances.map(({ prototypes, ...set }) => ({
          ...set,
          prototypes: prototypes.map(({ id, model }) => ({
            id,
            key: model.key,
          })),
        })),
        props: state.props,
        mounts: state.mounts,
        buildings: state.buildings,
      }),
    },
  };

  function report(fault: EnvironmentFault): void {
    if (!fault.told) tell(fault);
  }

  function attempt<Value>(
    segments: readonly (string | number)[],
    operation: () => Value,
  ): Value | undefined {
    try {
      return operation();
    } catch (error) {
      for (const fault of environmentFaults(error, segments)) report(fault);
      return undefined;
    }
  }

  function quietly<Value>(
    _: readonly (string | number)[],
    operation: () => Value,
  ): Value | undefined {
    try {
      return operation();
    } catch {
      return undefined;
    }
  }

  /** Name the place at which a reading ends that its entry cannot stand without. */
  function required<Value>(
    segments: readonly (string | number)[],
    operation: () => Value,
  ): Value {
    try {
      return operation();
    } catch (error) {
      throw new AggregateError(environmentFaults(error, segments));
    }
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
          const { surfaces, walkable } = body.space;
          const spaceId: string = qualify([id, body.space.id]);
          const at = ["entries", id, "content", "space"];
          if (walkable.some((key) => !surfaces.some((s) => s.id === key)))
            report(new EnvironmentFault([...at, "walkable"], "Unresolved walkable surface"));
          const patches = surfaces.flatMap((surface) => attempt([...at, "surfaces", surface.id], () =>
            // The parts of the object are its body below the face.
            [{ ...environmentPatch(owner, spaceId, surface, frame, walkable.includes(surface.id)),
              ...(model.scene.parts.length ? { depth: 0 } : {}) }]) ?? []);
          space(spaceId, [id, body.space.id], patches);
        }
        break;
      }
      case "terrain": {
        const terrain = prepared.get(id)!;
        terrain.emit();
        if (body.plantings?.length) terrainPlantings(builder, id, terrain.frame, terrain.parcel, body.plantings,
          terrain.drawing, terrain.exclusions, terrain.ground);
        space(owner, path, terrain.patches);
        const box = state.collisions.find((s) => s.entryId === owner && s.partId === null)?.bounds ??
          null;
        placements.push({
          id: owner,
          entryId: id,
          frame: terrain.frame,
          path,
          iterations: [],
          model: null,
          formKey: digest(terrain.drawing),
          bounds: box,
          anchored: true,
          anchoredParts: [],
        });
        break;
      }
      case "mass": {
        if (body.height <= 0)
          throw new EnvironmentFault(["entries", id, "content", "height"], "Expected positive height");
        const { scene, shapes } = environmentMass(
          qualify([id, "facade"]),
          body,
        );
        built([id, "facade"], frame, scene, shapes, body.finish.material);
        const record = buildingRecord(owner);
        record.models.push(scene);
        record.elements.push({
          id: "facade",
          kind: "facade",
          space: null,
          model: scene.id,
          parent: owner,
          transform: of(frame.position, frame.rotation),
        });
        state.buildings.push(record);
        break;
      }
      case "passage":
      case "carrier":
      case "furnishing":
      case "building":
        emitters.get(id)!();
        break;
      case "light":
        break;
    }
  }

  function qualify(path: Path): string {
    return [source.id, ...path].map((s: string): string => s.replaceAll("%", "%25").replaceAll("/", "%2F")).join(
      "/",
    );
  }

  /** The same turn of unit length, and none where there is none to take. */
  function unit(frame: Frame, segments: readonly (string | number)[]): Frame {
    const { x, y, z, w } = frame.rotation;
    const length: number = hypotBinary64(x, y, z, w);
    if (Math.abs(length - 1) <= 32 * Number.EPSILON) return frame;
    report(new EnvironmentFault(segments, "Expected a unit rotation"));
    return {
      position: frame.position,
      rotation: length > 0 && length < Infinity
        ? { x: x / length, y: y / length, z: z / length, w: w / length }
        : environmentFrame().rotation,
    };
  }

  function lookup(
    id: string,
    ref: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>,
  ): IEnvironmentInput.IModel {
    const model = pathValue(models, placedModelPath(id, ref));
    if (!model) throw new EnvironmentFault([], `Missing placed model ${ref.id}`,
      undefined, undefined, undefined, undefined, unavailable?.includes(id));
    return model;
  }

  function anchor(path: Path): Frame {
    const [id] = path;
    let found = failures.has(id) ? undefined : pathValue(frames, path);
    if (!found) {
      if (pending.has(id))
        throw new EnvironmentFault([], "Entries wait for each other: " + [...pending, id].join(" -> "));
      resolve(id);
      const origin = failures.get(id);
      if (origin)
        throw new EnvironmentFault([], `Entry ${id} is left out`, undefined, undefined, undefined, origin);
      found = pathValue(frames, path);
    }
    if (!found) throw new EnvironmentFault([], "Unknown anchor " + JSON.stringify(path),
      { kind: "alternatives", values: (names.get(id) ?? []).map((a) => a.path.join("/")) });
    return found;
  }

  function publish(path: Path, frame: Frame): void {
    const at = ["entries", path[0], "content"];
    const node = pathNode(frames, path);
    if (node.value) {
      report(
        new EnvironmentFault(at, `Duplicate anchor ${JSON.stringify(path)}`),
      );
      return;
    }
    const placed = unit(frame, at);
    node.value = placed;
    names.get(path[0])!.push({ path, frame: placed });
  }

  function resolve(id: string): void {
    const entry = entries.get(id);
    if (!entry || names.has(id)) return;
    pending.add(id);
    names.set(id, []);
    try {
      draft(id, entry);
    } catch (error) {
      const faults = environmentFaults(error, ["entries", id, "content"]);
      failures.set(id, faults[0]!);
      for (const fault of faults) report(fault);
    } finally {
      pending.delete(id);
    }
  }

  function draft(id: string, entry: IAutoMovieEnvironmentEntry): void {
    const body = entry.content;
    const local: Map<string, Frame> = new Map();
    const at = ["entries", id];
    if (body.type === "passage") {
      const start = required([...at, "content", "from"], () =>
        anchor(body.from),
      );
      const end = required([...at, "content", "to"], () => anchor(body.to));
      // A place between the ends that is not found is told, and the way goes on without it.
      const stops = (body.over ?? []).map((stop, i) =>
        attempt([...at, "content", "over", i], () => anchor(stop.at).position),
      );
      const next = stops.find((place) => place && (place.x !== start.position.x || place.z !== start.position.z)) ??
        end.position;
      const angle: number = atan2Binary64(
        next.x - start.position.x,
        next.z - start.position.z,
      );
      publish([id], environmentFrame(start.position, angle * 180 / Math.PI));
      publish([id, "from"], start);
      publish([id, "to"], end);
      emitters.set(id, () => environmentPassage(builder, id, body, stops));
      return;
    }
    if (body.type === "object") {
      const model = lookup(id, body.model);
      for (const [key, value] of modelSites(model)) local.set(key, value);
      for (const [key, value] of Object.entries(body.anchors ?? {}))
        local.set(key, unit(value, [...at, "content", "anchors", key]));
    }
    let request = entry.place;
    if (body.type === "carrier" && request?.by) {
      // The same reading tells its faults once the frame is known.
      const { course, stops } = readCarrier({ ...builder, report: () => undefined, attempt: quietly }, id, body);
      for (const { stop, carried } of stops) if (typeof stop.at === "number")
        local.set("stops/" + stop.id, prepareCompose(course.car(stop.at))(carried));
    }
    let room: Path | undefined;
    if (body.type === "furnishing" && body.room.type === "room") {
      if (request)
        report(new EnvironmentFault([...at, "place"], "A furnished building room already fixes the frame"));
      request = undefined;
      const matches: Path[] = [];
      for (const item of entries.values()) if (item.content.type === "building")
        for (const level of item.content.levels) for (
          const target of
          level.rooms
        ) {
          const key: Path = [item.id, level.id, target.id];
          if (key.join("/") === body.room.room) matches.push(key);
        }
      room = matches[0];
      const named = new EnvironmentFault(
        [...at, "content", "room"],
        "Name one building room",
      );
      if (!room) throw named;
      if (matches.length > 1) report(named);
    }
    const inside = room;
    const on = request?.on;
    // What it was to stand on is told, and without that it stands from the site's origin.
    const parent: Frame = inside
      ? required([...at, "content", "room"], () => anchor(inside))
      : on && attempt([...at, "place", "on"], () => anchor(on)) || root;
    const offset: Frame = unit(
      {
        position: request?.offset ?? environmentFrame().position,
        rotation: request?.turn ?? environmentFrame().rotation,
      },
      [...at, "place", "turn"],
    );
    let frame: Frame = prepareCompose(parent)(offset);
    if (request?.by) {
      const own = local.get(request.by.join("/"));
      if (!own)
        report(new EnvironmentFault([...at, "place", "by"], `Missing local anchor on ${id}`));
      if (own) frame = prepareCompose(frame)(inverse(own));
    }
    publish([id], frame);
    const world = prepareCompose(frame);
    if (body.type === "object")
      for (const [name, value] of local) publish([id, name], world(value));
    if (body.type === "carrier")
      emitters.set(id, environmentCarrier(builder, id, body, frame));
    if (body.type === "building")
      emitters.set(id, environmentBuilding(builder, id, body, frame));
    if (body.type === "furnishing") emitters.set(id, environmentFurnishing(builder, id, body, frame,
      inside ? builder.rooms.get(qualify(inside)) : undefined));
    if (body.type === "mass")
      builder.footprints.set(id, [environmentOutline(body.outline, frame).boundary]);
    if (body.type === "terrain") {
      const owner = qualify([id]);
      const terrain = terrainPatches(
        owner,
        id,
        body,
        frame,
        source.seed,
        builder,
      );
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
      const own: Frame = {
        position: joint.rest.translation,
        rotation: joint.rest.rotation,
      };
      joints.set(
        joint.id,
        joint.parent ? prepareCompose(joints.get(joint.parent)!)(own) : own,
      );
    }
    for (const site of model.scene.affordances ?? [])
      joints.set(site.id, { position: site.frame.translation, rotation: site.frame.rotation });
    siteFrames.set(model, joints);
    return joints;
  }

  function sites(
    path: Path,
    frame: Frame,
    model: IEnvironmentInput.IModel,
  ): void {
    const world = prepareCompose(frame);
    for (const [name, value] of modelSites(model))
      publish([...path, name], world(value));
  }

  function space(
    id: string,
    path: Path,
    patches: IEnvironmentState.IPatch[],
  ): void {
    const at = ["entries", path[0], "content"];
    if (spaces.some((s) => s.id === id))
      throw new EnvironmentFault(at, `Duplicate space ${id}`);
    const surfaces = new Set<string>();
    const kept = patches.filter(
      ({ support: { surfaceId } }) => surfaces.size < surfaces.add(surfaceId).size,
    );
    if (kept.length < patches.length)
      report(new EnvironmentFault(at, `Duplicate surface in ${id}`));
    spaces.push({ id, path, surfaces: [...surfaces] });
    state.patches.push(...kept);
    for (const patch of kept) state.collisions.push(groundShape(patch, digest));
  }

  function place(
    path: Path, frame: Frame, model: IEnvironmentInput.IModel, prop?: IAutoMovieEnvironmentObject["prop"],
    iterations: readonly number[] = [], moving: boolean = false,
  ): void {
    const id: string = qualify(path);
    const anchored: boolean = !prop && !moving;
    const fixed: readonly string[] = anchored ? model.fixed : [];
    const transform: IAutoMovieTransform = of(frame.position, frame.rotation);
    const extent = model.scene.parts.length
      ? restExtent(model.scene.parts)
      : null;
    const bounds: IAutoMovieWorldBounds | null = extent
      ? placedExtent(extent, transform)
      : null;
    const type = entries.get(path[0])!.content.type;
    if (extent && bounds && (type === "object" || type === "furnishing")) {
      const { min, max } = extent;
      const center = {
        x: min.x / 2 + max.x / 2,
        y: min.y / 2 + max.y / 2,
        z: min.z / 2 + max.z / 2,
      };
      state.sweeps.obstacles.push({
        node: id,
        bounds,
        box: {
          id,
          material: model.scene.id,
          kind: "box",
          transform: prepareCompose(frame)(environmentFrame(center)),
          halfExtents: {
            x: (max.x - min.x) / 2,
            y: (max.y - min.y) / 2,
            z: (max.z - min.z) / 2,
          },
        },
      });
    }
    placements.push({
      id,
      entryId: path[0],
      path,
      iterations,
      frame,
      model: model.publication,
      formKey: model.publication.key,
      bounds,
      anchored,
      anchoredParts: fixed,
    });
    for (const [part, shapes] of Object.entries(model.solids))
      for (const [index, shape] of shapes.entries())
        state.collisions.push(environmentShape(id, part, index, frame, shape, fixed.includes(part),
          model.publication.model.surfaces[part] ?? model.publication.model.material, model.publication.model.substances));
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
    const bounds: IAutoMovieWorldBounds = placedExtent(
      restExtent(scene.parts),
      of(frame.position, frame.rotation),
    );
    placements.push({
      id,
      entryId: path[0],
      path,
      iterations: [],
      frame,
      model: null,
      formKey: digest(scene),
      bounds,
      anchored: true,
      anchoredParts: scene.parts.map((part) => part.id),
    });
    for (const shape of shapes)
      state.collisions.push(environmentShape(id, shape.id, 0, frame, shape, true, material ?? null));
    state.drawings.push({ placement: id, model: scene });
  }
}
