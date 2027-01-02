import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieModel,
  IAutoMoviePhysicalShape,
  IAutoMoviePropSpec,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placedExtent } from "../family/placedExtent";
import { weldDistance } from "../mesh-topology/weldDistance";
import { detachModelData } from "../model-runtime/detachModelData";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { preparePhysicalShapeBoundsFromFrame } from "../physical-bounds/preparePhysicalShapeBoundsFromFrame";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { prepareAxisAngle } from "../rotation/quaternion";
import { scale } from "../vectors/vector3";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEntryFinding } from "./IEntryFinding";
import type { IEntryRecord } from "./IEntryRecord";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IVisualFinish } from "./IVisualFinish";
import type { IModelBoxes } from "./IModelBoxes";
import { appendSpaceLayout } from "./appendSpaceLayout";
import { applyLayoutCouplings } from "./applyLayoutCouplings";
import { checkOpenRegionWaterLevels } from "./checkOpenRegionWaterLevels";
import { checkPlacementSpans } from "./checkPlacementSpans";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { collectTreeModels } from "./collectTreeModels";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentLights } from "./environmentLights";
import { environmentLocalKey } from "./environmentLocalKey";
import { environmentPose } from "./environmentPose";
import { environmentProps } from "./environmentProps";
import { environmentShape } from "./environmentShape";
import { applyTerrainBorders } from "./applyTerrainBorders";
import { includeSpacePaths } from "./includeSpacePaths";
import { prepareEntryRecorder } from "./prepareEntryRecorder";
import { prepareGroundShapes } from "./prepareGroundShapes";
import { isUprightFrame } from "./isUprightFrame";
import { joinEnvironmentLinks } from "./joinEnvironmentLinks";
import { layPassage } from "./layPassage";
import { passageEnds } from "./passageEnds";
import { passageFrame } from "./passageFrame";
import { placedFrameKey } from "./placedFrameKey";
import { placedModelPath } from "./placedModelPath";
import { lowerHostOpenings } from "./lowerHostOpenings";
import { prepareModelBoxes } from "./prepareModelBoxes";
import { prepareTerrainCuts } from "./prepareTerrainCuts";
import { reconcileTerrainBorders } from "./reconcileTerrainBorders";
import { publishEnvironmentLayout } from "./publishEnvironmentLayout";
import { readEnvironmentFinish } from "./readEnvironmentFinish";
import { repaintEntryRecord } from "./repaintEntryRecord";
import { resolveEnvironmentKind } from "./resolveEnvironmentKind";
import { resolveModelControl } from "./resolveModelControl";
import { resolveSpaceStations } from "./resolveSpaceStations";
import { serializeModelTree } from "./serializeModelTree";
import { stationPathKey } from "./stationPathKey";
import { stripVisualFinish } from "./stripVisualFinish";
import { visualFinishKey } from "./visualFinishKey";
import { routeSites } from "./routeSites";

// SDFormat eb8f9aad src/FrameSemantics.cc:1745-1783, test/integration/frame.cc:504-528.
// Resolve dependencies first, then
// project in declaration order. Keep literal path tuples for every lookup.
/**
 * Lay an environment out as declared. What cannot be laid out is left out alone, and
 * what does not work out stands as stated; `tell` hears of both.
 *
 * With `framesOnly` it ends once every entry has its anchors. It then builds no solid,
 * light, prop or coupling and digests nothing.
 *
 * `prepared` holds child layouts already laid out at their place in this environment.
 * `watch` hears of every entry's faults with the step that met them, those already told
 * included. A retained evaluation collects its own model bindings in `products`.
 * With deferred products it binds the root laws, lights and publication keys
 * after this function returns the physical layout. It then also records what each entry gave
 * and read, and takes up the record of an entry for which both are as before. An entry whose
 * look alone changed has its record painted. Openings, props, links, borders and water levels
 * are always joined over the whole.
 *
 * With `apart` an entry that takes part in none of these arrives as it is laid out by itself,
 * so a layout with relations and one without them hold the same rows of it.
 *
 * @reference [SDFormat](https://github.com/gazebosim/sdformat): the resolution of
 * frames before their poses
 */
export function environmentLayout(
  {
    source,
    scope,
    models,
    postures,
    unavailable,
    layouts,
    parts,
    ways,
    spaceLinks,
    spaceStationAnchors,
    spaceStations,
    kinds,
  }: IEnvironmentInput, digest: (
    value: unknown,
  ) => string,
  tell: (fault: EnvironmentFault) => void,
  framesOnly: boolean = false,
  namespace?: {
    readonly id: string;
    readonly path: readonly string[];
    readonly installations?: Map<string, readonly string[]>;
    readonly actuators?: Map<string, { model: IEnvironmentInput.IModel; frame: IAutoMovieRigidTransform }>;
    /** Bodies of the whole, under qualified ids. The laws and lights of this layout are its own. */
    readonly bodies?: Pick<environmentLayout.IProducts, "deferred" | "prior">;
  },
  prepared?: ReadonlyMap<IEnvironmentInput.ILayout, environmentLayout.IPrepared>,
  watch?: (finding: IEntryFinding) => void,
  keepLocalBounds: boolean = false,
  products?: environmentLayout.IProducts,
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  let step: IEntryFinding["step"] = "shape";
  let hostReports: EnvironmentFault[] | undefined;
  /** The entry at work, with the notes of what it gives and reads. */
  let active: {
    readonly id: string;
    /** Its findings on the way to its place, which are told once every entry has one. */
    readonly trace?: IEntryRecord.Trace[];
    readonly notes?: IEntryRecord.IPhase;
    /** Set where its rows stand already and only what draws it is made anew. */
    readonly served?: IEntryRecord.IPhase;
  } | undefined;
  const entries: Map<string, IAutoMovieEnvironmentEntry> = new Map();
  const pending: Set<string> = new Set();
  /** Why each entry that is left out is. */
  const failures = new Map<string, EnvironmentFault>();
  const emitters = new Map<string, () => void>();
  const frames: IPathTree<string, Frame> = { next: new Map() };
  const names: Map<string, IAutoMovieEnvironmentAnchor[]> = new Map();
  const placements: IAutoMovieEnvironment.IPlacement[] = [];
  const spaces: IAutoMovieEnvironment.ISpace[] = [];
  const spaceIds = new Set<string>();
  const landings = new Map<string, string>();
  const extents: NonNullable<IEnvironmentState["extents"]> = new Map();
  const propPaths = new Map<string, readonly string[]>();
  type Measure = ReturnType<typeof preparePhysicalShapeBoundsFromFrame>;
  // Copies share source shapes only during construction. A later frame
  // needs just the readers of the solids that the definition publishes.
  const shapeBounds = keepLocalBounds ? new Map<IAutoMovieEnvironmentCollisionShape["geometry"], Measure>() : undefined;
  let sourceBounds: Map<IAutoMoviePhysicalShape, Measure> | undefined;
  const state: IEnvironmentState = {
    landings,
    extents,
    ...(shapeBounds && { shapeBounds }),
    // An entry laid out alone can stand in a layout whose other entries read these.
    ...(watch && { interiors: new Map(), footprints: new Map() }),
    layout: { id: source.id, scope, placements, spaces, key: "" },
    anchors: [],
    patches: [],
    grounds: [],
    collisions: [],
    worldKey: "",
    lights: [],
    sets: [],
    drawings: [],
    terrain: [],
    instances: [],
    instanceModels: [],
    props: [],
    fixtures: { next: new Map() },
    hosts: { next: new Map() },
    tracks: { next: new Map() },
    portals: [],
    links: [],
    layers: [],
    rooms: [],
    regions: [],
    spaceLinks: [],
    waters: [],
    hollows: [],
    borderContinuations: [],
    mounts: [],
    sweeps: { leaves: [], obstacles: [] },
    mechanism: { joints: [], laws: [], slides: [], ways: [] },
  };
  const things: environmentLayout.IProducts["things"] = products?.things ?? new Map();
  const deferred: environmentLayout.IDeferred | undefined = products?.deferred;
  const { deferred: laid, prior: former }: Pick<environmentLayout.IProducts, "deferred" | "prior"> =
    products ?? namespace?.bodies ?? {};
  const byModel = laid && new Map<IEnvironmentInput.IModel, environmentLayout.IDefinition>();
  const root: Frame = unit(source.frame ?? environmentFrame(), [
    "frame",
    "rotation",
  ]);
  const layerFrame: Frame | undefined = isUprightFrame(root) ? undefined : root;
  const siteFrames = new Map<IEnvironmentInput.IModel, Map<string, Frame>>();
  const posed = postures && new Map<string, IEnvironmentInput.IModel>();
  const fixedIds = new Map<IEnvironmentInput.IModel, ReadonlySet<string>>();
  const boxes: IModelBoxes = prepareModelBoxes();
  const shapeOf = prepareGroundShapes(digest);
  const actuators = namespace?.actuators ?? new Map<string, { model: IEnvironmentInput.IModel; frame: Frame }>();
  const installations = namespace?.installations ?? new Map<string, readonly string[]>();
  for (const part of parts ?? [])
    if (part.openingJoints) installations.set(qualify(part.path), part.openingJoints);
  const couplings: IEnvironmentBuilder["couplings"] = [];
  const tables: IEntryRecord.ITables = {
    landings, rooms: state.interiors ?? new Map(), footprints: state.footprints ?? new Map(),
  };
  const apart: environmentLayout.IApart | undefined = products?.apart;
  /** The entries that were laid out apart, whose rows are taken in at their turn. */
  const pieces = new Map<string, environmentLayout.IPiece>();
  /** Drawings of retained entries that were painted for this layout. */
  const repainted = new Set<unknown>();
  const recorder: prepareEntryRecorder.IRecorder | undefined = laid &&
    prepareEntryRecorder({ state, placements, spaces, couplings, tables });
  const traces = new Map<string, IEntryRecord.Trace[]>();
  /** What each entry was drafted with, and the record from which its draft was taken. */
  const drafts = new Map<string, {
    readonly key: string;
    readonly finish: IVisualFinish | null;
    readonly models: readonly IEnvironmentInput.IModel[];
    readonly notes: IEntryRecord.IPhase;
    readonly record?: IEntryRecord;
    /** The model objects that its record shows, by those of this request. */
    readonly held?: ReadonlyMap<IEnvironmentInput.IModel, IEnvironmentInput.IModel>;
  }>();
  /** Names below which a child or a way files paths of its own beside those of an entry. */
  const crossed = new Set<string>();
  if (recorder) {
    for (const { path, input } of layouts ?? [])
      if (path.length) crossed.add(path[0]!);
      else for (const { id } of input.source.entries) crossed.add(id);
    for (const { path } of ways ?? []) crossed.add(path[0]);
  }
  let occurrences: Map<string, unknown[]> | undefined;
  const cutsOf = prepareTerrainCuts(source, root);
  const builder: IEnvironmentBuilder = {
    ...boxes,
    state,
    ...(layerFrame ? { layerFrame } : {}),
    seed: source.seed,
    unit,
    record: (placement) => {
      placements.push(placement);
    },
    qualify,
    address,
    anchor,
    publish,
    lookup,
    space,
    built,
    place,
    sites,
    modelSites,
    ...(postures?.size && { poseAt, postureAt: (path: Path) => postures.get(qualify(path)) }),
    rooms: shared("rooms", tables.rooms),
    landings: shared("landings", landings),
    installations,
    footprints: shared("footprints", tables.footprints),
    terrainCuts: (id, frame) => {
      const rings = cutsOf(id, frame);
      active?.notes?.readings.push({ type: "cuts", frame, rings });
      return rings;
    },
    couplings,
    report,
    attempt,
  };
  for (const data of source.entries) {
    if (entries.has(data.id) || !data.id.trim()) {
      report(
        new EnvironmentFault(
          ["entries", data.id],
          "Missing or duplicate entry id",
        ),
      );
      continue;
    }
    entries.set(data.id, detachModelData<IAutoMovieEnvironmentEntry>(data));
  }
  // A space is explicit. An entry with the same name never stands in
  // for its model. Only exact path collisions are ambiguous.
  const children: IEnvironmentState[] = [];
  const anchors: IAutoMovieEnvironmentAnchor[] = [];
  if (layouts?.length || parts?.length || ways?.length) {
    const world = prepareCompose(root);
    const located = new Set<string>();
    const duplicate = (path: Path): void =>
      report(new EnvironmentFault(["space", ...path], "Duplicate environment path " + JSON.stringify(path)));
    const expose = (path: Path, frame: Frame): void => {
      const node = pathNode(frames, path);
      if (node.value || (path.length === 1 && entries.has(path[0]))) return duplicate(path);
      node.value = frame;
      anchors.push({ path, frame });
    };
    for (const layout of layouts ?? []) {
      const { path, frame, input } = layout;
      const ready = prepared?.get(layout);
      let child = ready?.state;
      if (ready) ready.faults.forEach((fault) => { report(fault); });
      if (!child) {
        const accepted = input.source.entries.filter((entry) => {
          const full: Path = path.length ? [path[0]!, ...path.slice(1), entry.id] : [entry.id];
          if (!pathValue(frames, full) && (full.length !== 1 || !entries.has(full[0]))) return true;
          duplicate(full);
          return false;
        });
        child = environmentLayout({
          ...input, postures, source: { ...input.source, entries: accepted, frame: frame ? world(frame) : root },
        }, digest, (fault) => report(new EnvironmentFault(
          ["space", ...path, "layout", ...fault.segments], fault.message, fault.feasible, fault.fix,
          fault.measured, fault.origin, fault.told,
        )), false, {
          id: source.id, path, installations, actuators,
          ...(laid && { bodies: { deferred: laid, prior: former } }),
        });
      }
      children.push(child);
      includeSpacePaths(state.fixtures, path, child.fixtures);
      for (const prop of child.props)
        propPaths.set(prop.node, ["space", ...path, "layout"]);
      for (const [key, spaceId] of child.landings ?? []) landings.set(key, spaceId);
      for (const anchor of child.anchors) {
        const full: Path = path.length ? [path[0]!, ...path.slice(1), ...anchor.path] : anchor.path;
        const node = pathNode(frames, full);
        if (node.value || (full.length === 1 && entries.has(full[0]))) duplicate(full);
        else node.value = anchor.frame;
      }
      for (const placement of child.layout.placements) located.add(placement.id);
    }
    for (const { path, frame, model: base, opening, iterations } of parts ?? []) {
      if (located.has(qualify(path)) || (!opening && (pathValue(frames, path) ||
        (path.length === 1 && entries.has(path[0]))))) {
        duplicate(path);
        continue;
      }
      const placed = postures?.get(qualify(path))?.frame ?? world(frame);
      const model = currentModel(path, base);
      // An opening's own anchor is the wall mount, not the model origin.
      if (!opening) expose(path, placed);
      const compose = prepareCompose(placed);
      for (const [name, own] of modelSites(model)) expose([...path, name], compose(own));
      located.add(qualify(path));
      place(path, placed, model, undefined, iterations, false, true);
    }
    const measured = ways && new Map<IAutoMovieModel, ReturnType<typeof restExtent>>();
    for (const { path, track, sections } of ways ?? []) {
      if (pathValue(frames, path) || (path.length === 1 && entries.has(path[0]))) {
        duplicate(path);
        continue;
      }
      const frame = world(track.frame);
      expose(path, frame);
      if (framesOnly) continue;
      pathNode(state.tracks, path).value = { ...track, frame, id: qualify(path) };
      for (const { source: section, scene, shapes } of sections) {
        const key: Path = [...path, section.id];
        const id = qualify(key);
        if (located.has(id) || pathValue(frames, key)) {
          duplicate(key);
          continue;
        }
        located.add(id);
        let extent = measured!.get(scene);
        if (!extent) measured!.set(scene, extent = restExtent(scene.parts));
        built(key, frame, scene, shapes, section.finish.material, undefined, extent);
      }
    }
  }
  for (const id of entries.keys()) resolve(id);
  const told = new Set<string>();
  for (const id of entries.keys()) announce(id);
  step = "content";
  for (const id of entries.keys()) {
    if (failures.has(id)) continue;
    if (!framesOnly) fill(id);
    for (const row of names.get(id)!) state.anchors.push(row);
  }
  if (framesOnly) return state;
  step = "whole";

  // Couplings can name a joint of a host fill. Place it before resolving the
  // joint table, retaining the declaration order of coupling, light and cut findings.
  const openings: EnvironmentFault[] = [];
  hostReports = openings;
  lowerHostOpenings(builder, source, root, entries, frames, spaces, digest, placements);
  hostReports = undefined;
  // Neither root selection nor joint laws feed the remaining geometric
  // work. Save the insertion points before appending the child mechanisms.
  if (deferred) {
    deferred.native = builder.couplings;
    deferred.joints = state.mechanism.joints.length;
    deferred.laws = state.mechanism.laws.length;
    deferred.couplingAt = deferred.faults.length;
    for (let i: number = 0; i < state.terrain.length; ++i) {
      const key: string = state.terrain[i]!.placement;
      if (!deferred.terrain.has(key)) deferred.terrain.set(key, i);
    }
    // The parent sees its own mounts, before child paths and terrain lifts.
    if (source.entries.some(({ content }) => content.type === "light")) {
      deferred.anchors = state.anchors.slice();
      deferred.placements = placements.length;
    }
  } else {
    applyLayoutCouplings(source, state, qualify, things, builder.couplings, report);
    environmentLights(source, state, report, namespace ? (id) => qualify([id]) : undefined, 1,
      (id, part) => things.get(id)?.model.fixed.includes(part) ?? false);
  }
  const declaredSpaceLinks: IAutoMovieEnvironmentSpaceLink[] = state.spaceLinks!;
  for (const link of source.links ?? [])
    declaredSpaceLinks.push(detachModelData<IAutoMovieEnvironmentSpaceLink>(link));
  if (spaceLinks) for (const link of spaceLinks) declaredSpaceLinks.push(link);
  for (const fault of openings) report(fault);
  if (namespace) return state;
  const prototypes = state.instanceModels && children.some((child) => child.instanceModels?.length)
    ? new Set(state.instanceModels.map(({ key }) => key)) : undefined;
  for (const [index, child] of children.entries()) {
    const { path, iterations } = layouts![index]!;
    appendSpaceLayout(state, placements, spaces, path, child, iterations, prototypes);
  }
  for (const row of anchors) state.anchors.push(row);
  const toRootFrame: (frame: Frame) => Frame = source.frame
    ? prepareCompose(source.frame)
    : (frame: Frame): Frame => frame;
  if (spaceStationAnchors?.length) {
    for (const anchor of spaceStationAnchors) {
      state.anchors.push({ path: anchor.path, frame: toRootFrame(anchor.frame) });
    }
  }
  if (spaceStations?.length) {
    const stationAnchorByKey = new Map<string, Frame>();
    for (const a of state.anchors) stationAnchorByKey.set(stationPathKey(a.path), a.frame);
    const identityRot = { x: 0, y: 0, z: 0, w: 1 } as const;
    for (const group of spaceStations) {
      const worldGroupStations = group.stations.map((st) =>
        st.focus !== undefined && !Array.isArray(st.focus)
          ? {
              ...st,
              focus: toRootFrame({
                position: st.focus as { readonly x: number; readonly y: number; readonly z: number },
                rotation: identityRot,
              }).position,
            }
          : st,
      );
      const resolved = resolveSpaceStations({
        stations: worldGroupStations,
        anchors: stationAnchorByKey,
        solids: state.collisions,
        basePath: ["space", ...group.basePath],
      });
      for (const fault of resolved.faults) report(fault);
      for (const anchor of resolved.anchors) {
        const fullPath: Path =
          group.spacePath.length > 0
            ? [group.spacePath[0]!, ...group.spacePath.slice(1), ...anchor.path]
            : anchor.path;
        state.anchors.push({ path: fullPath, frame: anchor.frame });
      }
    }
  }
  if (state.props.length)
    attempt(["entries"], () => environmentProps(state, report, propPaths));
  if (state.regions && state.regions.length > 0) {
    const overlapCheck = checkRegionOverlaps(state.regions);
    for (const fault of overlapCheck.faults) report(fault);
  }
  if (declaredSpaceLinks.length > 0) {
    const anchorByKey = new Map<string, Frame>();
    const port = stationPathKey;
    for (const a of state.anchors) anchorByKey.set(port(a.path), a.frame);
    const occurrence = port([source.id]);
    const landing = (path: Path): string => builder.landings.get(qualify(path)) ?? qualify(path);
    const gates = new Map<string, string>();
    const accepted = declaredSpaceLinks.filter(({ id, control, duration }) => {
      if (duration !== undefined && duration < 0) {
        report(new EnvironmentFault(["links", id, "duration"], "A crossing needs a nonnegative duration."));
        return false;
      }
      if (!control) return true;
      const found = pathValue(state.fixtures, control);
      if (found) {
        gates.set(id, found.id);
        return true;
      }
      if (control.length > 1) {
        const entryId = qualify([control[0], ...control.slice(1, -1)]);
        const owner = actuators.get(entryId);
        const joint = owner && resolveModelControl(owner.model, control.at(-1)!);
        if (owner && joint) {
          const fixtureId = qualify(control);
          pathNode(state.fixtures, control).value = {
            id: fixtureId, entryId, frame: owner.frame, jointIds: [joint], stops: null,
          };
          gates.set(id, fixtureId);
          return true;
        }
      }
      report(new EnvironmentFault(["links", id, "control"],
        "Missing link control " + JSON.stringify(control)));
      return false;
    });
    const joined = joinEnvironmentLinks({
      spaces: [],
      links: accepted.map((link) => ({
        id: link.id,
        ...(link.duration !== undefined && { duration: link.duration }),
        fromOccurrence: occurrence,
        fromPortal: port(link.from),
        fromSpace: landing(link.from),
        toOccurrence: occurrence,
        toPortal: port(link.to),
        toSpace: landing(link.to),
        ...(link.support !== undefined && { support: link.support }),
        ...(link.support === "holds" && { sites: routeSites(link.from, link.to) }),
        ...(link.reach !== undefined ? { reach: link.reach } : {}),
        ...(link.width !== undefined ? { width: link.width } : {}),
        ...(link.height !== undefined ? { height: link.height } : {}),
        direction:
          link.direction === "forward"
            ? "from-to"
            : link.direction === "backward"
              ? "to-from"
              : "both",
      })),
      state: {
        portFrame: (_occ, portalKey) => anchorByKey.get(portalKey),
      },
    });
    const missing = new Map(joined.refusals.filter((r) => r.kind === "missing-port")
      .map((r) => [r.linkId, r.message]));
    for (const link of declaredSpaceLinks) {
      const reason = missing.get(link.id);
      if (reason) for (const side of ["from", "to"] as const)
        if (!anchorByKey.has(port(link[side])))
          report(new EnvironmentFault(["links", link.id, side], reason));
    }
    const existingPortals = new Set(state.portals.map((p) => p.id));
    for (const portal of joined.graph.portals) {
      if (!existingPortals.has(portal.id)) {
        state.portals.push(portal);
        existingPortals.add(portal.id);
      }
    }
    for (const edge of joined.graph.links) {
      const fixtureId = gates.get(edge.connectorId);
      state.links.push(fixtureId === undefined ? edge : { ...edge, fixtureId });
    }
  }
  // Reconcile declared terrain borders (#8816).
  const borderParcels: reconcileTerrainBorders.IParcel[] = [];
  let hasDeclaredBorders: boolean = false;
  for (const entry of entries.values())
    if (entry.type === "place" && entry.content.type === "terrain" && entry.content.borders?.length) {
      hasDeclaredBorders = true;
      break;
    }
  const parcels: Map<string, number> | undefined = hasDeclaredBorders
    ? new Map() : undefined;
  if (parcels) for (let i: number = 0; i < state.terrain.length; ++i) {
    const key: string = state.terrain[i]!.placement;
    if (!parcels.has(key)) parcels.set(key, i);
  }
  if (parcels) for (const [entryId, entry] of entries) {
    if (entry.type !== "place" || entry.content.type !== "terrain") continue;
    const at: number | undefined = parcels.get(qualify([entryId]));
    if (at === undefined) continue;
    const tr: IEnvironmentState.ITerrain = state.terrain[at]!;
    borderParcels.push({
      id: entryId,
      terrain: entry.content,
      frame: tr.frame,
      rule: tr.rule,
      faces: tr.pathFaces ? [...tr.faces, ...tr.pathFaces] : tr.faces,
    });
  }
  if (hasDeclaredBorders && borderParcels.length > 0) {
    const borderRes = reconcileTerrainBorders({ parcels: borderParcels });
    applyTerrainBorders(state, borderParcels, borderRes, qualify, digest);
    for (const fault of borderRes.faults) report(fault);
    state.borderContinuations?.push(...borderRes.continuations);
  }
  // Check water level consistency across open connected regions (#8829).
  if (state.waters && state.waters.length > 1 && state.regions && state.regions.length > 0) {
    const portalSpace = new Map(state.portals.map((p) => [p.id, p.spaceId]));
    const openPairs: { readonly fromSpaceId: string; readonly toSpaceId: string }[] = [];
    for (const link of state.links) {
      const fromSpaceId = portalSpace.get(link.from);
      const toSpaceId = portalSpace.get(link.to);
      if (fromSpaceId && toSpaceId && fromSpaceId !== toSpaceId) {
        openPairs.push({ fromSpaceId, toSpaceId });
      }
    }
    if (openPairs.length > 0) {
      for (const fault of checkOpenRegionWaterLevels(state.waters, state.regions, openPairs)) {
        report(fault);
      }
    }
  }
  // The incremental assembler checks its own entries after projecting them.
  if (!watch) {
    checkPlacementSpans(placements, extents, report);
    for (const [index, child] of children.entries())
      checkPlacementSpans(child.layout.placements, child.extents, report, ["space", ...layouts![index]!.path, "layout"]);
  }
  // Namespaced children and watched entries are inputs to an enclosing
  // layout. Only that layout publishes the ordered world and layout keys.
  if (namespace || watch || deferred) return state;
  return publishEnvironmentLayout(state, digest);

  function report(fault: EnvironmentFault): void {
    if (hostReports) hostReports.push(fault);
    else hear(fault, false);
  }

  function hear(fault: EnvironmentFault, fatal: boolean): void {
    if (active?.served) return;
    const finding: IEntryFinding = { fault, step, fatal };
    if (active?.trace) {
      active.trace.push(finding);
      return;
    }
    active?.notes?.trace.push(finding);
    utter(finding);
  }

  function utter(finding: IEntryFinding): void {
    watch?.(finding);
    if (!finding.fault.told) tell(finding.fault);
  }

  /**
   * Tell what an entry met on the way to its place, and in between what those met for which
   * it waited. A retained draft asks for all of them first, so the order is restored here.
   */
  function announce(id: string): void {
    if (told.has(id)) return;
    told.add(id);
    for (const row of traces.get(id) ?? [])
      if ("waits" in row) announce(row.waits);
      else utter(row);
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

  /** Name the place at which a reading ends that its entry cannot stand without. */
  function required<Value>(
    segments: readonly (string | number)[],
    operation: () => Value,
  ): Value {
    try {
      return operation();
    } catch (error) {
      throw new AggregateError(environmentFaults(error, segments), "A required layout value is unavailable.");
    }
  }

  function qualify(path: Path): string {
    const full = namespace ? [namespace.id, ...namespace.path, ...path] : [source.id, ...path];
    return stationPathKey(full);
  }

  function address(path: Path): string {
    const full = namespace ? [...namespace.path, ...path] : path;
    return stationPathKey(full);
  }

  /**
   * The same turn of unit length, and none where there is none to take. A turn that its
   * contract admits is brought to length one without a word.
   */
  function unit(frame: Frame, segments: readonly (string | number)[]): Frame {
    const { x, y, z, w } = frame.rotation;
    const length: number = hypotBinary64(x, y, z, w);
    const off: number = Math.abs(length - 1);
    if (off <= weldDistance(1)) return frame;
    if (off > UNIT_TOLERANCE)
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
    if (!model) {
      const label = !ref || typeof ref !== "object" ? undefined : "part" in ref
        ? (ref.part?.type === "reference" ? ref.part.id : ref.part?.type)
        : ref.id;
      throw new EnvironmentFault([], `Missing placed model ${label}`,
        undefined, undefined, undefined, undefined, unavailable?.includes(id));
    }
    return currentModel([id], drafts.get(id)?.held?.get(model) ?? model);
  }

  function currentModel(path: Path, model: IEnvironmentInput.IModel): IEnvironmentInput.IModel {
    return poseAt(path, model) ?? model;
  }

  function poseAt(path: Path, model: IEnvironmentInput.IModel): IEnvironmentInput.IModel | undefined {
    if (!postures || !posed) return undefined;
    const id = qualify(path);
    const posture = postures.get(id);
    if (!posture) return undefined;
    const known = posed.get(id);
    if (known) return known;
    const value = environmentPose(model, posture.sample);
    posed.set(id, value);
    return value;
  }

  /** A table of the layout that notes who reads from it and who writes to it. */
  function shared<Value>(
    table: keyof IEntryRecord.ITables,
    target: Map<string, Value>,
  ): Pick<Map<string, Value>, "get" | "set"> {
    return {
      get: (key) => {
        // Contents drawn since the draft can have written here. What is made anew
        // for that draft reads what the draft read.
        const before = active?.served?.readings.find((reading) =>
          reading.type === "table" && reading.table === table && reading.key === key);
        if (before?.type === "table") return before.value as Value | undefined;
        const value: Value | undefined = target.get(key);
        if (active?.notes && !owns(active.id, table, key))
          active.notes.readings.push({ type: "table", table, key, value });
        return value;
      },
      set: (key, value) => {
        if (active?.served) return target;
        const own: Map<string, unknown> | undefined = active?.notes?.tables[table];
        own?.set(key, value);
        return target.set(key, value);
      },
    };
  }

  function owns(id: string, table: keyof IEntryRecord.ITables, key: string): boolean {
    if (table === "footprints") return key === id;
    const owner: string = qualify([id]);
    return key === owner || key.startsWith(owner + "/");
  }

  function anchor(path: Path): Frame {
    const reader = active;
    let found: Frame | undefined;
    try {
      found = seek(path);
      return found;
    } finally {
      if (reader && path) {
        const [id] = path;
        if (id !== reader.id && names.has(id)) reader.trace?.push({ waits: id });
        const { notes } = reader;
        // A refusal can name entries that this one never read.
        if (notes && !found) notes.settled = false;
        else if (notes && found) {
          if (id !== reader.id)
            notes.readings.push({ type: "anchor", path, frame: found, fixture: pathValue(state.fixtures, path) });
          // A part can file a site below the name of an entry.
          else if (!names.get(id)?.some(({ frame }) => frame === found)) notes.settled = false;
        }
      } else if (reader?.notes) reader.notes.settled = false;
    }
  }

  function seek(path: Path): Frame {
    if (!path) throw new EnvironmentFault([], "Missing anchor path");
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
    if (active?.served) return;
    const at = ["entries", path[0], "content"];
    const node = pathNode(frames, path);
    if (node.value) {
      // Another owner can have filed it first, and be gone in a later layout.
      if (active?.notes) active.notes.settled = false;
      report(
        new EnvironmentFault(at, `Duplicate anchor ${JSON.stringify(path)}`),
      );
      return;
    }
    const placed = unit(frame, at);
    node.value = placed;
    const row: IAutoMovieEnvironmentAnchor = { path, frame: placed };
    names.get(path[0])!.push(row);
    active?.notes?.anchors.push(row);
  }

  function resolve(id: string): void {
    const entry = entries.get(id);
    if (!entry || names.has(id)) return;
    pending.add(id);
    names.set(id, []);
    // The entry that waits for this one goes on at its own step.
    const waiting = step;
    const waiter = active;
    // Its rows would then stand on both sides of those of this entry.
    if (recorder?.take(waiter?.notes) && waiter?.notes) waiter.notes.settled = false;
    step = "shape";
    const early: IEntryRecord.Trace[] = [];
    traces.set(id, early);
    active = { id, trace: early };
    try {
      if (apart?.takes(id) && entry.type !== "connect" && settle(id, entry)) return;
      step = "shape";
      const recorded: boolean = recorder !== undefined && !crossed.has(id) && !apart?.takes(id);
      const finish = recorded ? readEnvironmentFinish(entry.content) : null;
      const key: string | undefined = recorded ? keyOf(id, entry, finish) : undefined;
      const record: IEntryRecord | undefined = key === undefined
        ? undefined : former?.entries.get(qualify([id]));
      const shown: IEnvironmentInput.IModel[] = [];
      if (key !== undefined) collectTreeModels(models.next.get(id), shown);
      const standing: IEntryRecord | undefined = record && record.key === key
        ? repaintEntryRecord(record, shown, entry.content, finish, repainted) : undefined;
      if (key !== undefined && standing && recall(id, standing.draft)) {
        traces.set(id, standing.draft.trace);
        // What is drawn anew beside its retained rows shows the same model objects as they do.
        const held = new Map<IEnvironmentInput.IModel, IEnvironmentInput.IModel>();
        for (const [i, model] of shown.entries()) if (!held.has(model)) held.set(model, standing.models[i]!);
        drafts.set(id, {
          key, finish: standing.finish, models: standing.models, notes: standing.draft, record: standing, held,
        });
      } else {
        const notes: IEntryRecord.IPhase | undefined = key === undefined ? undefined : recorder?.phase();
        const trace: IEntryRecord.Trace[] = notes?.trace ?? [];
        traces.set(id, trace);
        active = { id, trace, ...(notes && { notes }) };
        draft(id, entry);
        if (notes && key !== undefined) {
          recorder?.close(id, notes);
          drafts.set(id, { key, finish: visualFinishKey(finish, null), models: shown, notes });
        }
      }
    } catch (error) {
      const faults = environmentFaults(error, ["entries", id, "content"]);
      failures.set(id, faults[0]!);
      for (const fault of faults) hear(fault, true);
    } finally {
      recorder?.take(undefined);
      active = waiter;
      step = waiting;
      pending.delete(id);
    }
  }

  /**
   * Take an entry up as it is laid out apart, once its place is known. The answer is `false`
   * where another owner holds one of its names, and it is then laid out in place.
   */
  function settle(id: string, entry: Exclude<IAutoMovieEnvironmentEntry, { type: "connect" }>): boolean {
    const at = ["entries", id];
    const placing: IEntryRecord.Trace[] = [];
    const on = entry.place?.on;
    active = { id, trace: placing };
    step = "place";
    const parent: Frame = on && attempt([...at, "place", "on"], () => anchor(on)) || root;
    const offset: Frame = unit(
      {
        position: entry.place?.offset ?? environmentFrame().position,
        rotation: entry.place?.turn ?? environmentFrame().rotation,
      },
      [...at, "place", "turn"],
    );
    const piece = apart!.place(id, parent, offset, ({ anchors: own, layout }) =>
      !own.some(({ path }) => pathValue(frames, path)) && !layout.spaces.some((row) => spaceIds.has(row.id)));
    if (!piece) return false;
    const { findings, worldState } = piece;
    const fatal: IEntryFinding | undefined = findings.find((finding) => finding.fatal);
    const trace: IEntryRecord.Trace[] = findings.filter((finding) => finding.step === "shape");
    // An entry that has no shape never asks where it stands.
    if (fatal?.step !== "shape")
      trace.push(...placing, ...findings.filter((finding) => finding.step === "place"));
    traces.set(id, trace);
    if (fatal) {
      failures.set(id, fatal.fault);
      return true;
    }
    const own = names.get(id)!;
    for (const row of worldState.anchors) {
      pathNode(frames, row.path).value = row.frame;
      own.push(row);
    }
    includeSpacePaths(state.fixtures, [], worldState.fixtures);
    for (const [key, value] of worldState.landings ?? []) landings.set(key, value);
    for (const [key, value] of worldState.interiors ?? []) tables.rooms.set(key, value);
    for (const [key, value] of worldState.footprints ?? []) tables.footprints.set(key, value);
    for (const [key, thing] of piece.things ?? []) things.set(key, thing);
    for (const row of worldState.layout.placements) {
      const model = piece.things?.get(row.id)?.model;
      if (model?.joints.length) actuators.set(row.id, { model, frame: row.frame });
    }
    admit(id, piece);
    return true;
  }

  /** Lay a passage apart once every entry has its place. */
  function cross(
    id: string, from: Frame, to: Frame, stops: environmentLayout.IApartWay["stops"],
  ): boolean {
    const own = names.get(id)!;
    // One of its three anchors is missing where another owner holds the name.
    const piece = apart?.takes(id) && own.length === 3 ? apart.connect(id, {
      from, to, stops, anchors: own, frameOf: (path) => pathValue(frames, path),
      fixtures: state.fixtures, landings,
    }, ({ layout }) => !layout.spaces.some((row) => spaceIds.has(row.id))) : undefined;
    if (!piece) return false;
    admit(id, piece);
    include(id, piece);
    return true;
  }

  function admit(id: string, piece: environmentLayout.IPiece): void {
    pieces.set(id, piece);
    for (const row of piece.worldState.layout.spaces) spaceIds.add(row.id);
    for (const [key, value] of piece.worldState.extents ?? []) extents.set(key, value);
  }

  /** Append the rows of an entry that was laid out apart, and tell what its content met. */
  function include(id: string, { worldState, findings }: environmentLayout.IPiece): void {
    for (const finding of findings) if (finding.step === "content") utter(finding);
    const generated = new Set<string>();
    for (const row of worldState.layout.placements) if (row.model === null) generated.add(row.id);
    const first: number = state.drawings.length;
    const drawn: number[] = [];
    for (const [i, row] of worldState.drawings.entries()) if (generated.has(row.placement)) drawn.push(first + i);
    if (deferred && drawn.length) deferred.built.set(id, drawn);
    // Its anchors have their names already. Emitters and their sets are bound over the whole.
    appendSpaceLayout(state, placements, spaces, [], { ...worldState, anchors: [], lights: [], sets: [] });
    recorder?.take(undefined);
  }

  /** Draw an entry that has its place, or take up what it drew before from the same inputs. */
  function fill(id: string): void {
    const piece = pieces.get(id);
    if (piece) return include(id, piece);
    const drafted = drafts.get(id);
    const owner: string = qualify([id]);
    if (drafted?.record) laid?.shown.set(owner, drafted.record.models);
    active = { id };
    if (drafted?.record && laid && recall(id, drafted.record.content)) {
      for (const row of drafted.record.content.trace) if (!("waits" in row)) utter(row);
      laid.entries.set(owner, drafted.record);
      laid.recalled.add(owner);
      active = undefined;
      return;
    }
    if (drafted?.record) {
      active = { id, served: drafted.notes };
      recorder?.redo(() => draft(id, entries.get(id)!));
      step = "content";
    }
    const notes: IEntryRecord.IPhase | undefined = drafted && recorder?.phase();
    active = { id, ...(notes && { notes }) };
    recorder?.take(undefined);
    attempt(["entries", id, "content"], () => emitters.get(id)?.());
    if (notes && drafted && laid) {
      const cut = builder.sweepCuts?.get(owner);
      if (cut) notes.sweepCut = cut;
      recorder?.close(id, notes);
      if (notes.settled && drafted.notes.settled)
        laid.entries.set(owner, {
          key: drafted.key, finish: drafted.finish, models: drafted.models, draft: drafted.notes, content: notes,
        });
    }
    active = undefined;
  }

  /** Everything that an entry reads without asking another one, except for how it looks. */
  function keyOf(
    id: string, entry: IAutoMovieEnvironmentEntry, finish: ReturnType<typeof readEnvironmentFinish>,
  ): string {
    if (!occurrences) {
      const table = new Map<string, unknown[]>();
      occurrences = table;
      const base: string = qualify([""]);
      const file = (name: string, row: unknown): void => {
        if (!name.startsWith(base)) return;
        const end: number = name.indexOf("/", base.length);
        const owner: string = end < 0 ? name : name.slice(0, end);
        const rows = table.get(owner);
        if (rows) rows.push(row);
        else table.set(owner, [row]);
      };
      for (const [name, { sample, frame, slide }] of postures ?? [])
        file(name, ["posture", name, sample.state, frame ?? null, slide ?? null]);
      for (const [name, joints] of installations) file(name, ["installation", name, joints]);
    }
    const own: unknown[] | undefined = occurrences.get(qualify([id]));
    return environmentLocalKey([
      { ...entry, content: stripVisualFinish(entry.content, finish) },
      // A sampled pose makes a scene of its own, which has no counterpart in another look.
      serializeModelTree(models.next.get(id), Boolean(postures?.size && own)), unavailable?.includes(id) ?? false,
      source.seed ?? null, root, own ?? null,
    ]);
  }

  /** Take up a phase of an entry again where all that it read from others has the same answer. */
  function recall(id: string, phase: IEntryRecord.IPhase): boolean {
    if (!recorder || !laid) return false;
    for (const reading of phase.readings) if (!holds(id, reading)) return false;
    if (phase.anchors.some(({ path }) => pathValue(frames, path)) ||
      phase.rows.spaces.some((row) => spaceIds.has(row.id))) return false;
    const own = names.get(id)!;
    for (const row of phase.anchors) {
      pathNode(frames, row.path).value = row.frame;
      own.push(row);
    }
    for (const row of phase.rows.spaces) spaceIds.add(row.id);
    for (const [key, value] of phase.things) things.set(key, value);
    for (const [key, value] of phase.actuators) actuators.set(key, value);
    for (const [key, value] of phase.definitions) laid.definitions.set(key, value);
    for (const [key, value] of phase.bodies) laid.bodies.set(key, value);
    if (phase.sweepCut) (builder.sweepCuts ??= new Map()).set(qualify([id]), phase.sweepCut);
    if (entries.get(id)!.content.type === "building") state.buildingFinish ??= new Map();
    const first: number = state.drawings.length;
    if (deferred && phase.built.length) deferred.built.set(id, phase.built.map((index) => first + index));
    recorder.append(id, phase, laid.retained);
    for (const row of phase.rows.drawings) if (repainted.has(row)) laid.retained.delete(row);
    return true;
  }

  function holds(id: string, reading: IEntryRecord.Reading): boolean {
    if (reading.type === "table") return alike(tables[reading.table].get(reading.key), reading.value);
    if (reading.type === "cuts") return alike(cutsOf(id, reading.frame), reading.rings);
    if (reading.type === "rooms") {
      const entry = entries.get(id)!;
      return entry.type !== "connect" && alike(
        resolveEnvironmentKind(entry.content.type, kinds)?.rooms?.(entry.content, entries.values()),
        reading.rooms,
      );
    }
    let frame: Frame;
    try {
      frame = anchor(reading.path);
    } catch {
      // The entry is then drafted anew and tells of it.
      return false;
    }
    return placedFrameKey(frame, reading.frame) === reading.frame &&
      alike(pathValue(state.fixtures, reading.path), reading.fixture);
  }

  function alike(a: unknown, b: unknown): boolean {
    return a === b || (a !== undefined && b !== undefined && environmentLocalKey(a) === environmentLocalKey(b));
  }

  function draft(id: string, entry: IAutoMovieEnvironmentEntry): void {
    const at = ["entries", id];
    if (entry.type === "connect") {
      const body = entry.content;
      const [start, end] = passageEnds(id, body, anchor);
      // A place between the ends that is not found is told, and the way goes on without it.
      const stops = (body.over ?? []).map((stop, i) =>
        attempt([...at, "content", "over", i], () => anchor(stop.at).position),
      );
      publish([id], passageFrame(start.position, end.position, stops, layerFrame));
      publish([id, "from"], start);
      publish([id, "to"], end);
      emitters.set(id, () => {
        if (!cross(id, start, end, stops)) layPassage(builder, id, body, stops);
      });
      return;
    }
    const body = entry.content;
    const kind = resolveEnvironmentKind(body.type, kinds);
    if (!kind) {
      throw new EnvironmentFault(
        [...at, "content", "type"],
        `Unknown environment content kind "${String(body.type)}"`,
      );
    }
    let request = entry.place;
    const local: ReadonlyMap<string, Frame> = kind.anchors?.(builder, id, body, request?.by !== undefined) ??
      new Map();
    step = "place";
    let room: Path | undefined;
    const rooms = kind.rooms?.(body, entries.values());
    if (kind.rooms) active?.notes?.readings.push({ type: "rooms", rooms });
    if (rooms) {
      if (request)
        report(new EnvironmentFault([...at, "place"], "A furnished building room already fixes the frame"));
      request = undefined;
      room = rooms[0];
      const named = new EnvironmentFault(
        [...at, "content", "room"],
        "Name one building room",
      );
      if (!room || rooms.length > 1 || (body.type === "furnishing" &&
        entries.get(room[0])?.content.type !== "building")) throw named;
    }
    const inside = room;
    const on = request?.on;
    // What it was to stand on is told, and without that it stands from the site's origin.
    const parent: Frame = inside
      ? required([...at, "content", "room"], () => anchor(inside))
      : on && attempt([...at, "place", "on"], () => anchor(on)) || (products?.parent ?? root);
    if (inside && body.type === "furnishing" && !builder.rooms.get(qualify(inside)))
      throw new EnvironmentFault([...at, "content", "room"], "Name a room with an interior floor.");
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
    publish([id], body.type === "enclosed" && body.frame ? body.frame : frame);
    const lay = kind.lay?.(builder, id, body, { frame, anchors: local, room });
    if (lay) emitters.set(id, lay);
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
      let frame = joint.parent ? prepareCompose(joints.get(joint.parent)!)(own) : own;
      const values = model.state && Object.hasOwn(model.state, joint.id) ? model.state[joint.id] : undefined;
      if (values) for (const [i, axis] of joint.axes.entries()) {
        const home = axis.home ?? 0;
        const delta = (values[i] ?? home) - home;
        if (!delta) continue;
        frame = prepareCompose(frame)(axis.unit === "deg"
          ? { position: { x: 0, y: 0, z: 0 }, rotation: prepareAxisAngle(axis.direction)(delta) }
          : environmentFrame(scale(axis.direction, delta)));
      }
      joints.set(joint.id, frame);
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
    const world = prepareCompose(postures?.get(qualify(path))?.frame ?? frame);
    for (const [name, value] of modelSites(currentModel(path, model)))
      publish([...path, name], world(value));
  }

  function space(
    id: string,
    path: Path,
    patches: IEnvironmentState.IPatch[],
    frame?: Frame | null,
  ): void {
    if (active?.served) return;
    const at = ["entries", path[0], "content"];
    if (spaceIds.has(id)) {
      if (active?.notes) active.notes.settled = false;
      throw new EnvironmentFault(at, `Duplicate space ${id}`);
    }
    const surfaces = new Set<string>();
    const kept = patches.filter(
      ({ support: { surfaceId } }) => surfaces.size < surfaces.add(surfaceId).size,
    );
    if (kept.length < patches.length)
      report(new EnvironmentFault(at, `Duplicate surface in ${id}`));
    spaceIds.add(id);
    const ownFrame: Frame | undefined = frame === null
      ? undefined
      : frame && !isUprightFrame(frame)
        ? frame
        : layerFrame;
    spaces.push({
      id,
      path,
      surfaces: [...surfaces],
      ...(ownFrame ? { frame: ownFrame } : {}),
    });
    for (const row of kept) state.patches.push(row);
    for (const patch of kept) state.collisions.push(...shapeOf(patch));
  }

  function fixedParts(model: IEnvironmentInput.IModel): ReadonlySet<string> {
    let known = fixedIds.get(model);
    if (!known) fixedIds.set(model, known = new Set(model.fixed));
    return known;
  }

  function place(
    path: Path, frame: Frame, model: IEnvironmentInput.IModel, prop?: IAutoMovieEnvironmentObject["prop"],
    iterations: readonly number[] = [], moving: boolean = false, part: boolean = false,
  ): void {
    const id: string = qualify(path);
    model = currentModel(path, model);
    frame = postures?.get(id)?.frame ?? frame;
    const notes: IEntryRecord.IPhase | undefined = active?.notes;
    const thing = { path, model };
    things.set(id, thing);
    notes?.things.set(id, thing);
    if (model.joints.length) {
      const actuator = { model, frame };
      actuators.set(id, actuator);
      notes?.actuators.set(id, actuator);
    }
    const anchored: boolean = !prop && !moving;
    const fixed: readonly string[] = anchored ? model.fixed : [];
    // The declaration may have changed elsewhere in the joined layout.
    // Share local shape readers by publication and actual joint state,
    // but require the same qualified path and frame for world-space rows.
    let definition: environmentLayout.IDefinition | undefined = byModel?.get(model);
    let key: string | undefined;
    if (laid && !definition) {
      key = environmentLocalKey([
        model.structure?.() ?? model.publication.key, model.scene.id, model.state ?? null, model.fixed,
        Object.keys(model.solids),
      ]);
      definition = laid.definitions.get(key) ?? former?.definitions.get(key);
      if (definition) {
        byModel!.set(model, definition);
        laid.definitions.set(key, definition);
      }
    }
    // Each entry that shares a definition records it, since any of them can be the one that stays.
    if (definition) notes?.definitions.set(definition.key, definition);
    const prior = definition && former?.bodies.get(id);
    const retained = prior && prior.definition === definition && prior.anchored === anchored &&
      placedFrameKey(frame, prior.frame) === prior.frame ? prior : undefined;
    const extent = definition ? definition.extent : model.scene.parts.length ? boxes.extent(model) : null;
    if (extent) extents.set(id, extent);
    const bounds: IAutoMovieWorldBounds | null = retained ? retained.bounds : extent
      ? placedExtent(extent, of(frame.position, frame.rotation))
      : null;
    if (
      extent &&
      bounds &&
      (part || resolveEnvironmentKind(entries.get(path[0])!.content.type, kinds)?.obstacle)
    ) {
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
      bounds,
      anchored,
      anchoredParts: fixed,
    });
    if (retained && laid) {
      for (const solid of retained.solids) {
        state.collisions.push(solid);
        laid.retained.add(solid);
      }
      laid.bodies.set(id, retained);
      notes?.bodies.set(id, retained);
    } else {
      const fixedSet: ReadonlySet<string> | undefined = anchored ? fixedParts(model) : undefined;
      const first: number = state.collisions.length;
      const readers: Measure[] | undefined = laid && !definition ? [] : undefined;
      const { surfaces, material, substances } = model.publication.model;
      for (const [name, shapes] of Object.entries(model.solids)) {
        const partAnchored: boolean = fixedSet !== undefined && fixedSet.has(name);
        const surface = Object.hasOwn(surfaces, name) ? surfaces[name] ?? material : material;
        for (const [index, shape] of shapes.entries()) {
          let measure: Measure | undefined =
            definition?.readers[state.collisions.length - first] ?? sourceBounds?.get(shape);
          if (!measure) {
            measure = preparePhysicalShapeBoundsFromFrame(shape);
            (sourceBounds ??= new Map()).set(shape, measure);
          }
          readers?.push(measure);
          const solid: IAutoMovieEnvironmentCollisionShape =
            environmentShape(id, name, index, frame, shape, partAnchored, surface, substances, measure);
          shapeBounds?.set(solid.geometry, measure);
          state.collisions.push(solid);
        }
      }
      if (laid) {
        if (!definition) {
          definition = { key: key!, extent, readers: readers! };
          byModel!.set(model, definition);
          laid.definitions.set(definition.key, definition);
          notes?.definitions.set(definition.key, definition);
        }
        const body: environmentLayout.IBody = {
          definition, frame, anchored, bounds, solids: state.collisions.slice(first),
        };
        laid.bodies.set(id, body);
        notes?.bodies.set(id, body);
      }
    }
    const scene = prop ? { ...model.scene, id } : model.scene;
    state.drawings.push({ placement: id, model: scene });
    if (prop) {
      const spec: IAutoMoviePropSpec = { ...prop, node: id, model: scene };
      if (prop.placement?.relations.some((r) => r.local)) {
        spec.placement = {
          ...prop.placement,
          relations: prop.placement.relations.map((relation) => {
            if (!relation.local) return relation;
            const { local: _local, target, ...rest } = relation;
            return { ...rest, target: target.kind === "prop-affordance"
              ? { ...target, prop: qualify([target.prop]) }
              : { ...target, environment: qualify([target.environment]) } };
          }),
        };
      }
      state.props.push(spec);
    }
  }

  function built(
    path: Path, frame: Frame, scene: IAutoMovieModel, shapes: readonly IAutoMoviePhysicalShape[],
    material?: AutoMovieModelMaterial,
    release?: IAutoMovieEnvironment.IPlacement["release"],
    extent = restExtent(scene.parts),
  ): void {
    const id: string = qualify(path);
    extents.set(id, extent);
    const bounds: IAutoMovieWorldBounds = placedExtent(
      extent,
      of(frame.position, frame.rotation),
    );
    placements.push({
      id,
      entryId: path[0],
      path,
      iterations: [],
      frame,
      model: null,
      bounds,
      anchored: true,
      anchoredParts: scene.parts.map((part) => part.id),
      ...(release && { release }),
    });
    for (const shape of shapes) {
      const measure: Measure = preparePhysicalShapeBoundsFromFrame(shape);
      const solid = environmentShape(
        id,
        shape.id,
        0,
        frame,
        shape,
        true,
        material ?? null,
        undefined,
        measure,
      );
      shapeBounds?.set(solid.geometry, measure);
      state.collisions.push(solid);
      state.sweeps.obstacles.push({
        node: id,
        bounds: solid.bounds,
        box: shape.kind === "box" ? { ...shape, transform: solid.frame } : null,
      });
    }
    if (deferred && step === "content") {
      const indices: number[] | undefined = deferred.built.get(path[0]);
      if (indices) indices.push(state.drawings.length);
      else deferred.built.set(path[0], [state.drawings.length]);
    }
    // A nested entry records its own drawing offsets even when only its parent
    // owns the deferred layout. Replay needs those offsets to apply a new finish.
    if (recorder && active?.notes) active.notes.built.push(recorder.drawn(active.notes));
    state.drawings.push({ placement: id, model: scene });
  }
}

export namespace environmentLayout {
  /** The bindings belong to the occurrence, including the selected poses of its fills. */
  export interface IProducts {
    readonly things: Map<string, {
      readonly path: IAutoMovieEnvironmentAnchor["path"];
      readonly model: IEnvironmentInput.IModel;
    }>;
    readonly deferred?: IDeferred;
    /** Read only during construction. The new result owns its own tables. */
    readonly prior?: IDeferred;
    /** Lays out the entries that no relation of this layout reaches into. */
    readonly apart?: IApart;
    /** The resolved anchor of an entry that is laid out alone, beside the frame of its site. */
    readonly parent?: IAutoMovieRigidTransform;
  }

  /**
   * The source of entries laid out one by one. `fits` tells whether no other owner holds
   * a name of the result, and a result that does not fit is not kept.
   */
  export interface IApart {
    readonly takes: (id: string) => boolean;

    /** Called on the way to its place, with the anchor that carries the entry. */
    readonly place: (
      id: string,
      parent: IAutoMovieRigidTransform,
      offset: IAutoMovieRigidTransform,
      fits: (state: IEnvironmentState) => boolean,
    ) => IPiece | undefined;

    /** Called once every entry has its place. */
    readonly connect: (
      id: string,
      way: IApartWay,
      fits: (state: IEnvironmentState) => boolean,
    ) => IPiece | undefined;
  }

  /** What a passage reads of the entries at its ends. */
  export interface IApartWay {
    readonly from: IAutoMovieRigidTransform;
    readonly to: IAutoMovieRigidTransform;
    readonly stops: readonly (IAutoMovieVector3 | undefined)[];

    /** Its own anchors, its middle first. */
    readonly anchors: readonly IAutoMovieEnvironmentAnchor[];
    readonly frameOf: (path: IAutoMovieEnvironmentAnchor["path"]) => IAutoMovieRigidTransform | undefined;
    readonly fixtures: IEnvironmentState["fixtures"];
    readonly landings: Pick<ReadonlyMap<string, string>, "get">;
  }

  /** One entry in the world, with what it met at each step. Its rows are shared and never changed. */
  export interface IPiece {
    readonly worldState: IEnvironmentState;
    readonly findings: readonly IEntryFinding[];
    readonly things?: IProducts["things"] | undefined;
  }

  /** Ordered shape readers of a placed model in its own coordinates. */
  export interface IDefinition {
    /** The structure, posed state, fixed parts and solid order that it was read from. */
    readonly key: string;
    readonly extent: ReturnType<IModelBoxes["extent"]> | null;
    readonly readers: readonly ReturnType<typeof preparePhysicalShapeBoundsFromFrame>[];
  }

  /** A single occurrence before any host removes material from it. */
  export interface IBody {
    readonly definition: IDefinition;
    readonly frame: IAutoMovieRigidTransform;
    readonly anchored: boolean;
    readonly bounds: IAutoMovieWorldBounds | null;
    readonly solids: readonly IAutoMovieEnvironmentCollisionShape[];
  }

  /** Root contributions before child rows are appended in the combined layout. */
  export interface IDeferred {
    readonly faults: EnvironmentFault[];
    readonly built: Map<string, number[]>;
    readonly terrain: Map<string, number>;
    readonly definitions: Map<string, IDefinition>;
    readonly bodies: Map<string, IBody>;
    /** What each entry gave, under its qualified id, for the next layout. */
    readonly entries: Map<string, IEntryRecord>;
    /** The entries of this layout that stand entirely as an earlier one made them. */
    readonly recalled: Set<string>;
    /** The models that the rows of a retained entry show, where these are older objects. */
    readonly shown: Map<string, readonly IEnvironmentInput.IModel[]>;
    /** Solids, supports, routes and drawings that an earlier layout made. */
    readonly retained: Set<unknown>;
    native: IEnvironmentBuilder["couplings"];
    joints: number;
    laws: number;
    anchors: IAutoMovieEnvironmentAnchor[];
    placements: number;
    couplingAt: number;
  }

  /** A child laid out in the world before the whole, with its paths still its own. */
  export interface IPrepared {
    readonly state: IEnvironmentState;

    /** Its findings in their order, each at its place in the enclosing declaration. */
    readonly faults: readonly EnvironmentFault[];
  }
}
