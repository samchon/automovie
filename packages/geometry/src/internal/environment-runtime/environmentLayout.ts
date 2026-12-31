import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentCoupling,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieModel,
  IAutoMoviePhysicalShape,
  IAutoMoviePropSpec,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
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
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IModelBoxes } from "./IModelBoxes";
import { appendSpaceLayout } from "./appendSpaceLayout";
import { checkOpenRegionWaterLevels } from "./checkOpenRegionWaterLevels";
import { checkPlacementSpans } from "./checkPlacementSpans";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { environmentCouplings } from "./environmentCouplings";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentLights } from "./environmentLights";
import { environmentPose } from "./environmentPose";
import { environmentProps } from "./environmentProps";
import { environmentShape } from "./environmentShape";
import { applyTerrainBorders } from "./applyTerrainBorders";
import { includeSpacePaths } from "./includeSpacePaths";
import { prepareGroundShapes } from "./prepareGroundShapes";
import { isUprightFrame } from "./isUprightFrame";
import { joinEnvironmentLinks } from "./joinEnvironmentLinks";
import { layPassage } from "./layPassage";
import { passageEnds } from "./passageEnds";
import { passageFrame } from "./passageFrame";
import { placedModelPath } from "./placedModelPath";
import { lowerHostOpenings } from "./lowerHostOpenings";
import { prepareModelBoxes } from "./prepareModelBoxes";
import { prepareTerrainCuts } from "./prepareTerrainCuts";
import { reconcileTerrainBorders } from "./reconcileTerrainBorders";
import { resolveEnvironmentCoupling } from "./resolveEnvironmentCoupling";
import { resolveEnvironmentKind } from "./resolveEnvironmentKind";
import { resolveModelControl } from "./resolveModelControl";
import { resolveSpaceStations } from "./resolveSpaceStations";
import { stationPathKey } from "./stationPathKey";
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
 * included.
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
  },
  prepared?: ReadonlyMap<IEnvironmentInput.ILayout, environmentLayout.IPrepared>,
  watch?: (finding: IEntryFinding) => void,
  keepLocalBounds: boolean = false,
): IEnvironmentState {
  type Frame = IAutoMovieRigidTransform;
  type Path = IAutoMovieEnvironmentAnchor["path"];
  let step: IEntryFinding["step"] = "shape";
  let hostReports: EnvironmentFault[] | undefined;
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
  const things = new Map<string, { path: Path; model: IEnvironmentInput.IModel }>();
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
    rooms: new Map(),
    landings,
    installations,
    footprints: new Map(),
    terrainCuts: prepareTerrainCuts(source, root),
    couplings: [],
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
        )), false, { id: source.id, path, installations, actuators });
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
  step = "content";
  for (const id of entries.keys()) {
    if (failures.has(id)) continue;
    if (!framesOnly)
      attempt(["entries", id, "content"], () => emitters.get(id)?.());
    for (const row of names.get(id)!) state.anchors.push(row);
  }
  if (framesOnly) return state;
  step = "whole";
  for (const [i, coupling] of detachModelData<IAutoMovieEnvironmentCoupling[]>(source.couplings ?? []).entries()) {
    const lowered = resolveEnvironmentCoupling(coupling);
    if (!lowered.success) {
      for (const err of lowered.errors) {
        report(
          new EnvironmentFault(
            ["couplings", i, ...layoutCouplingPathSegments(err.path)],
            err.reason,
          ),
        );
      }
      continue;
    }
    builder.couplings.push({ coupling: lowered.value, segments: ["couplings", i] });
  }
  // Couplings can name a joint of a host fill. Place it before resolving the
  // joint table, retaining the declaration order of coupling, light and cut findings.
  const openings: EnvironmentFault[] = [];
  hostReports = openings;
  lowerHostOpenings(builder, source, root, entries, frames, spaces, digest, placements);
  hostReports = undefined;
  environmentCouplings(builder, things);
  environmentLights(source, state, report, namespace ? (id) => qualify([id]) : undefined, 1,
    (id, part) => things.get(id)?.model.fixed.includes(part) ?? false);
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
  for (const [entryId, entry] of entries) {
    if (entry.type !== "place" || entry.content.type !== "terrain") continue;
    if (entry.content.borders?.length) hasDeclaredBorders = true;
    const tr = state.terrain.find((t) => t.placement === qualify([entryId]));
    if (!tr) continue;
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
  const worldKey: string = digest(state.collisions);
  return {
    ...state,
    worldKey,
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
        collisions: worldKey,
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
        layers: state.layers,
        mechanism: state.mechanism,
      }),
    },
  };

  function report(fault: EnvironmentFault): void {
    if (hostReports) hostReports.push(fault);
    else hear(fault, false);
  }

  function hear(fault: EnvironmentFault, fatal: boolean): void {
    watch?.({ fault, step, fatal });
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
    return currentModel([id], model);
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

  function anchor(path: Path): Frame {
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
    // The entry that waits for this one goes on at its own step.
    const waiting = step;
    step = "shape";
    try {
      draft(id, entry);
    } catch (error) {
      const faults = environmentFaults(error, ["entries", id, "content"]);
      failures.set(id, faults[0]!);
      for (const fault of faults) hear(fault, true);
    } finally {
      step = waiting;
      pending.delete(id);
    }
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
      emitters.set(id, () => layPassage(builder, id, body, stops));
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
      : on && attempt([...at, "place", "on"], () => anchor(on)) || root;
    if (inside && body.type === "furnishing" && !builder.rooms.has(qualify(inside)))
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
    const at = ["entries", path[0], "content"];
    if (spaceIds.has(id))
      throw new EnvironmentFault(at, `Duplicate space ${id}`);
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
    things.set(id, { path, model });
    if (model.joints.length) actuators.set(id, { model, frame });
    const anchored: boolean = !prop && !moving;
    const fixed: readonly string[] = anchored ? model.fixed : [];
    const fixedSet: ReadonlySet<string> | undefined = anchored ? fixedParts(model) : undefined;
    const transform: IAutoMovieTransform = of(frame.position, frame.rotation);
    const extent = model.scene.parts.length ? boxes.extent(model) : null;
    if (extent) extents.set(id, extent);
    const bounds: IAutoMovieWorldBounds | null = extent
      ? placedExtent(extent, transform)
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
    const { surfaces, material, substances } = model.publication.model;
    for (const [part, shapes] of Object.entries(model.solids)) {
      const partAnchored: boolean = fixedSet !== undefined && fixedSet.has(part);
      const surface = Object.hasOwn(surfaces, part) ? surfaces[part] ?? material : material;
      for (const [index, shape] of shapes.entries()) {
        let measure: Measure | undefined = sourceBounds?.get(shape);
        if (!measure) {
          measure = preparePhysicalShapeBoundsFromFrame(shape);
          (sourceBounds ??= new Map()).set(shape, measure);
        }
        const solid: IAutoMovieEnvironmentCollisionShape =
          environmentShape(id, part, index, frame, shape, partAnchored, surface, substances, measure);
        shapeBounds?.set(solid.geometry, measure);
        state.collisions.push(solid);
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
    state.drawings.push({ placement: id, model: scene });
  }
}

export namespace environmentLayout {
  /** A child laid out in the world before the whole, with its paths still its own. */
  export interface IPrepared {
    readonly state: IEnvironmentState;

    /** Its findings in their order, each at its place in the enclosing declaration. */
    readonly faults: readonly EnvironmentFault[];
  }
}

function layoutCouplingPathSegments(path: string): (string | number)[] {
  const out: (string | number)[] = [];
  const trimmed: string = path.replace(/^\$input\.?/, "");
  if (!trimmed) return out;
  for (const match of trimmed.matchAll(/([^.[\]]+)|\[(\d+)\]/g)) {
    if (match[1] !== undefined) out.push(match[1]);
    else if (match[2] !== undefined) out.push(Number(match[2]));
  }
  return out;
}
