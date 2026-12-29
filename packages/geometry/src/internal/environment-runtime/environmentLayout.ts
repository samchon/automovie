import type {
  AutoMovieModelMaterial,
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCoupling,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentHostOpening,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieModel,
  IAutoMoviePhysicalShape,
  IAutoMoviePropSpec,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placedExtent } from "../family/placedExtent";
import { weldDistance } from "../mesh-topology/weldDistance";
import { detachModelData } from "../model-runtime/detachModelData";
import { restExtent } from "../model-runtime/restExtent";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { inverse, prepareCompose } from "../rigid-transforms/rigidTransform";
import { of } from "../rigid-transforms/transform/of";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentBuilder } from "./IEnvironmentBuilder";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import type { IModelBoxes } from "./IModelBoxes";
import { appendSpaceLayout } from "./appendSpaceLayout";
import { applyHollowedHostCutouts } from "./applyHollowedHostCutouts";
import { checkRegionOverlaps } from "./checkRegionOverlaps";
import { collectLayoutHosts } from "./collectLayoutHosts";
import { cutHostOpening } from "./cutHostOpening";
import { environmentCouplings } from "./environmentCouplings";
import { environmentFaults } from "./environmentFaults";
import { environmentFrame } from "./environmentFrame";
import { environmentLights } from "./environmentLights";
import { environmentProps } from "./environmentProps";
import { environmentShape } from "./environmentShape";
import { groundShape } from "./groundShape";
import { isUprightFrame } from "./isUprightFrame";
import { joinEnvironmentLinks } from "./joinEnvironmentLinks";
import { layPassage } from "./layPassage";
import { placedModelPath } from "./placedModelPath";
import { prepareHollowedMatter } from "./prepareHollowedMatter";
import { prepareHostMatterIndex } from "./prepareHostMatterIndex";
import { prepareModelBoxes } from "./prepareModelBoxes";
import { prepareWaterQuery } from "./prepareWaterQuery";
import { reconcileTerrainBorders } from "./reconcileTerrainBorders";
import { resolveEnvironmentKind } from "./resolveEnvironmentKind";
import { resolveSpaceStations } from "./resolveSpaceStations";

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
 * @reference [SDFormat](https://github.com/gazebosim/sdformat): the resolution of
 * frames before their poses
 */
export function environmentLayout(
  {
    source,
    scope,
    models,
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
  namespace?: { readonly id: string; readonly path: readonly string[] },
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
  const placements: IAutoMovieEnvironment.IPlacement[] = [];
  const spaces: IAutoMovieEnvironment.ISpace[] = [];
  const spaceIds = new Set<string>();
  const state: IEnvironmentState = {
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
    releasedPieces: [],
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
  const fixedIds = new Map<IEnvironmentInput.IModel, ReadonlySet<string>>();
  const boxes: IModelBoxes = prepareModelBoxes();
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
    rooms: new Map(),
    landings: new Map(),
    footprints: new Map(),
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
    for (const { path, frame, input } of layouts ?? []) {
      const child = environmentLayout({
        ...input, source: { ...input.source, frame: frame ? world(frame) : root },
      }, digest, (fault) => report(new EnvironmentFault(
        ["space", ...path, "layout", ...fault.segments], fault.message, fault.feasible, fault.fix,
        fault.measured, fault.origin, fault.told,
      )), false, { id: source.id, path });
      children.push(child);
      for (const anchor of child.anchors) {
        const full: Path = path.length ? [path[0]!, ...path.slice(1), ...anchor.path] : anchor.path;
        const node = pathNode(frames, full);
        if (node.value || (full.length === 1 && entries.has(full[0]))) duplicate(full);
        else node.value = anchor.frame;
      }
      for (const placement of child.layout.placements) located.add(placement.id);
    }
    for (const { path, frame, model, opening } of parts ?? []) {
      if (located.has(qualify(path)) || (!opening && (pathValue(frames, path) ||
        (path.length === 1 && entries.has(path[0]))))) {
        duplicate(path);
        continue;
      }
      const placed = world(frame);
      // An opening's own anchor is the wall mount, not the model origin.
      if (!opening) expose(path, placed);
      const compose = prepareCompose(placed);
      for (const [name, own] of modelSites(model)) expose([...path, name], compose(own));
      located.add(qualify(path));
      place(path, placed, model, undefined, [], false, true);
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
        built(key, frame, scene, shapes, section.finish.material, extent);
      }
    }
  }
  for (const id of entries.keys()) resolve(id);
  for (const id of entries.keys()) {
    if (failures.has(id)) continue;
    if (!framesOnly)
      attempt(["entries", id, "content"], () => emitters.get(id)?.());
    state.anchors.push(...names.get(id)!);
  }
  if (framesOnly) return state;
  builder.couplings.push(...detachModelData<IAutoMovieEnvironmentCoupling[]>(source.couplings ?? [])
    .map((coupling, i) => ({ coupling, segments: ["couplings", i] })));
  environmentCouplings(builder, things);
  environmentLights(source, state, report, namespace ? (id) => qualify([id]) : undefined);
  if (namespace) return state;
  for (const [index, child] of children.entries())
    appendSpaceLayout(state, placements, spaces, layouts![index]!.path, child);
  state.anchors.push(...anchors);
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
    for (const a of state.anchors) stationAnchorByKey.set(a.path.join("/"), a.frame);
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
    attempt(["entries"], () => environmentProps(state, report));
  if (state.regions && state.regions.length > 1) {
    const overlapCheck = checkRegionOverlaps(state.regions);
    for (const fault of overlapCheck.faults) report(fault);
  }
  const appliedHostOpenings: {
    readonly id: string;
    readonly hostId: string;
    readonly fromPath: Path | null;
    readonly toPath: Path | null;
    readonly frame: Frame;
    readonly width: number;
    readonly height: number;
    readonly passage: boolean;
    readonly outline?: readonly IAutoMovieVector2[];
  }[] = [];
  if (source.openings?.length) {
    const layoutHosts = collectLayoutHosts(state, entries, frames);
    const layoutHostIndex = prepareHostMatterIndex(layoutHosts);
    for (const rawOpening of source.openings) {
      const opening = detachModelData<IAutoMovieEnvironmentHostOpening>(rawOpening);
      const cut = cutHostOpening({
        builder,
        entryId: source.id,
        opening,
        hosts: layoutHosts,
        hostIndex: layoutHostIndex,
        basePath: ["openings", opening.id],
      });
      for (const fault of cut.faults) report(fault);
      if (cut.applied && cut.frame && cut.clear) {
        appliedHostOpenings.push({
          id: opening.id,
          hostId: cut.hostId,
          fromPath: opening.from,
          toPath: opening.to,
          frame: cut.frame,
          width: cut.width,
          height: cut.height,
          passage: cut.passage !== null,
          ...(opening.outline ? { outline: opening.outline } : {}),
        });
        const openPath: Path = ["openings", opening.id];
        state.anchors.push({ path: openPath, frame: cut.frame });
        if (cut.passage) {
          state.portals.push({
            id: qualify(openPath),
            spaceId: opening.from ? qualify(opening.from) : qualify([source.id]),
            kind: "opening",
            frame: cut.frame,
            width: cut.clear.x,
            height: cut.clear.y,
          });
        }
      }
    }
  }
  const declaredSpaceLinks: IAutoMovieEnvironmentSpaceLink[] = [
    ...(source.links ?? []).map((link) =>
      detachModelData<IAutoMovieEnvironmentSpaceLink>(link),
    ),
    ...(spaceLinks ?? []),
  ];
  if (declaredSpaceLinks.length > 0) {
    state.spaceLinks?.push(...declaredSpaceLinks);
    const anchorByKey = new Map<string, Frame>();
    for (const a of state.anchors) anchorByKey.set(a.path.join("/"), a.frame);
    const joined = joinEnvironmentLinks({
      spaces: [],
      links: declaredSpaceLinks.map((link) => ({
        id: link.id,
        fromOccurrence: source.id,
        fromPortal: link.from.join("/"),
        toOccurrence: source.id,
        toPortal: link.to.join("/"),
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
    const existingPortals = new Set(state.portals.map((p) => p.id));
    for (const portal of joined.graph.portals) {
      if (!existingPortals.has(portal.id)) {
        state.portals.push(portal);
        existingPortals.add(portal.id);
      }
    }
    for (const edge of joined.graph.links) {
      state.links.push(edge);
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
    });
  }
  if (hasDeclaredBorders && borderParcels.length > 0) {
    const borderRes = reconcileTerrainBorders({ parcels: borderParcels });
    for (const fault of borderRes.faults) report(fault);
    state.borderContinuations?.push(...borderRes.continuations);
  }
  // Hollow ground or solid matter by named `#8812` regions (#8838).
  const regionByKey = new Map<string, NonNullable<IEnvironmentState["regions"]>[number]>();
  for (const r of state.regions ?? []) {
    regionByKey.set(r.path.join("/"), r);
    regionByKey.set(r.spaceId, r);
  }
  const roughnessBySpaceId = new Map<
    string,
    NonNullable<Extract<IAutoMovieEnvironmentEntry, { type: "place" }>["content"] extends infer C
      ? C extends { readonly type: "enclosed"; readonly roughness?: infer R }
        ? R
        : never
      : never>
  >();
  for (const [entryId, entry] of entries) {
    if (entry.type === "place" && entry.content.type === "enclosed" && entry.content.roughness) {
      const reg = regionByKey.get(entryId);
      if (reg) roughnessBySpaceId.set(reg.spaceId, entry.content.roughness);
    }
  }
  for (const [entryId, entry] of entries) {
    if (entry.type !== "place") continue;
    if (entry.content.type !== "terrain" && entry.content.type !== "mass") continue;
    const hollowPaths = entry.content.hollows;
    if (!hollowPaths?.length) continue;
    const hostSpaceId: string = qualify([entryId]);
    const matchedRegions: NonNullable<IEnvironmentState["regions"]>[number][] = [];
    for (let idx: number = 0; idx < hollowPaths.length; ++idx) {
      const key: string = hollowPaths[idx]!.join("/");
      const found = regionByKey.get(key);
      if (!found) {
        report(
          new EnvironmentFault(
            ["entries", entryId, "content", "hollows", idx],
            `Unknown hollowing region "${key}"`,
            {
              kind: "alternatives",
              values: [...new Set((state.regions ?? []).map((r) => r.path.join("/")))],
            },
          ),
        );
        continue;
      }
      matchedRegions.push(found);
    }
    const hostPlacement = placements.find((p) => p.entryId === entryId);
    const hostBounds = hostPlacement?.bounds;
    if (!hostBounds || matchedRegions.length === 0) continue;

    // Match declared `#8828` openings on this host to hollowing regions as real mouths.
    const matchedByPath = new Map(matchedRegions.map((r) => [r.path.join("/"), r]));
    const matchedBySpace = new Map(matchedRegions.map((r) => [r.spaceId, r]));
    const mouthOpenings: {
      readonly id: string;
      readonly spaceId: string;
      readonly frame: Frame;
      readonly width: number;
      readonly height: number;
      readonly passage: boolean;
      readonly outline?: readonly IAutoMovieVector2[];
    }[] = [];
    for (const op of appliedHostOpenings) {
      const targetsHost: boolean =
        op.hostId === entryId ||
        op.hostId === hostSpaceId ||
        op.hostId === `${entryId}/facade` ||
        op.hostId === `${hostSpaceId}/facade`;
      const fromRegion = op.fromPath
        ? (matchedByPath.get(op.fromPath.join("/")) ?? matchedBySpace.get(qualify(op.fromPath)))
        : undefined;
      const toRegion = op.toPath
        ? (matchedByPath.get(op.toPath.join("/")) ?? matchedBySpace.get(qualify(op.toPath)))
        : undefined;
      let targetRegion = fromRegion ?? toRegion;
      if (!targetRegion && targetsHost) {
        // Fallback when opening targets the host without naming a region: pick the nearest hollowing region.
        let bestDist: number = Infinity;
        for (const reg of matchedRegions) {
          const cx: number = (reg.bounds.min.x + reg.bounds.max.x) * 0.5;
          const cy: number = (reg.bounds.min.y + reg.bounds.max.y) * 0.5;
          const cz: number = (reg.bounds.min.z + reg.bounds.max.z) * 0.5;
          const d: number = hypotBinary64(
            hypotBinary64(op.frame.position.x - cx, op.frame.position.y - cy),
            op.frame.position.z - cz,
          );
          if (d < bestDist) {
            bestDist = d;
            targetRegion = reg;
          }
        }
      }
      if (!targetRegion || (!targetsHost && !fromRegion && !toRegion)) continue;
      mouthOpenings.push({
        id: op.id,
        spaceId: targetRegion.spaceId,
        frame: op.frame,
        width: op.width,
        height: op.height,
        passage: op.passage,
        ...(op.outline ? { outline: op.outline } : {}),
      });
    }

    const effectiveHostBounds: IAutoMovieWorldBounds =
      entry.content.type === "terrain"
        ? {
            min: { x: hostBounds.min.x, y: -Infinity, z: hostBounds.min.z },
            max: hostBounds.max,
          }
        : hostBounds;
    const hollowed = prepareHollowedMatter({
      hostId: hostSpaceId,
      hostBounds: effectiveHostBounds,
      regions: matchedRegions,
      roughnessBySpaceId,
      mouths: mouthOpenings.map((m) => ({
        id: m.id,
        spaceId: m.spaceId,
        center: m.frame.position,
        radius: Math.max(m.width, m.height, 1) * 0.5,
      })),
    });
    for (const fault of hollowed.faults) report(fault);
    state.hollows?.push(hollowed);
    applyHollowedHostCutouts({
      hostEntryId: entryId,
      hostKind: entry.content.type,
      hostSpaceId,
      hostBounds,
      hostFinish: entry.content.finish,
      regions: matchedRegions,
      hollowed,
      mouthOpenings,
      state,
      spaces,
      digest,
    });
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
      const waterCheck = prepareWaterQuery({
        waters: state.waters,
        regions: state.regions,
        openPortals: openPairs,
      });
      for (const fault of waterCheck.faults) report(fault);
    }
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
      throw new AggregateError(environmentFaults(error, segments));
    }
  }

  function qualify(path: Path): string {
    const full = namespace ? [namespace.id, ...namespace.path, ...path] : [source.id, ...path];
    return full.map((s: string): string => s.replaceAll("%", "%25").replaceAll("/", "%2F")).join(
      "/",
    );
  }

  function address(path: Path): string {
    const full = namespace ? [...namespace.path, ...path] : path;
    return full.join("/");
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
    if (!(off <= UNIT_TOLERANCE))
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
      const label: string = "part" in ref
        ? (ref.part.type === "reference" ? ref.part.id : ref.part.type)
        : ref.id;
      throw new EnvironmentFault([], `Missing placed model ${label}`,
        undefined, undefined, undefined, undefined, unavailable?.includes(id));
    }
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
    const at = ["entries", id];
    if (entry.type === "connect") {
      const body = entry.content;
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
      if (!room) throw named;
      if (rooms.length > 1) report(named);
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
    state.patches.push(...kept);
    for (const patch of kept) state.collisions.push(groundShape(patch, digest));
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
    things.set(id, { path, model });
    const anchored: boolean = !prop && !moving;
    const fixed: readonly string[] = anchored ? model.fixed : [];
    const fixedSet: ReadonlySet<string> | undefined = anchored ? fixedParts(model) : undefined;
    const transform: IAutoMovieTransform = of(frame.position, frame.rotation);
    const extent = model.scene.parts.length ? boxes.extent(model) : null;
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
      const surface = surfaces[part] ?? material;
      for (const [index, shape] of shapes.entries())
        state.collisions.push(environmentShape(id, part, index, frame, shape, partAnchored, surface, substances));
    }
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
    extent = restExtent(scene.parts),
  ): void {
    const id: string = qualify(path);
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
    });
    for (const shape of shapes) {
      const solid = environmentShape(
        id,
        shape.id,
        0,
        frame,
        shape,
        true,
        material ?? null,
      );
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
