import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryMath,
  AutoMovieGeometryText,
  AutoMovieGeometryTextDigest,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieModelMaterial,
  IAutoMovieCompiledEnvironment,
  IAutoMovieConstraintError,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieProductionAcousticResponse,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import { resolveConstructionLossDb } from "./resolveConstructionLossDb";

const { cross, length, subtract } = AutoMovieGeometryVector3;
const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Standard furnished-room mean surface absorption fallback when a compiled room
 * face carries no material absorption table (matches Film's `meanFreeSeconds`
 * 0.2 Eyring reference).
 */
const DEFAULT_SURFACE_ABSORPTION: number = 0.2;
const MIN_ABSORPTION: number = 0.02;
const MAX_ABSORPTION: number = 0.99;

/** Standard octave-band center frequencies (Hz) for cross-room transmission (#8846). */
const TRANSMISSION_BANDS_HZ: readonly [number, number, number] = [250, 1000, 4000];

/**
 * Default construction sound transmission loss in dB across `[250, 1000, 4000]` Hz (#8846).
 *
 * A 30 dB door at 1 kHz gives exact amplitude `sqrt(10^-3) ≈ 0.03162` closed,
 * `sqrt(0.5 + 0.5 * 10^-3) = sqrt(0.5005) ≈ 0.70746` half-open, and `1.0` fully open.
 * A solid partition is strictly more lossy at every band (`open > half > closed > wall`).
 */
const DEFAULT_DOOR_LOSS_DB: readonly [number, number, number] = [20, 30, 34];
const DEFAULT_WALL_LOSS_DB: readonly [number, number, number] = [24, 35, 45];

/** Maximum hop count for multi-room airborne transmission search. */
const MAX_TRANSMISSION_HOPS: number = 8;

/** Sentinel graph node representing outdoors (`to === null` / `behind === null`). */
const OUTDOOR_NODE: string = "\0__outdoor__";

interface IAcousticEdge {
  readonly order: number;
  readonly from: string;
  readonly to: string;
  readonly kind: "hole" | "opening" | "wall";
  readonly faceId: string;
  readonly opening?: IAutoMovieEnvironmentRoomFace.IOpening;
  readonly openingArea: number;
  readonly restFilledArea: number;
  readonly lossDb: readonly [number, number, number];
  readonly measured: boolean;
}

interface IPreparedPlaceRoom {
  readonly spaceId: string;
  readonly path: readonly [string, ...string[]];
  readonly inside: readonly [string, ...string[]] | null;
  readonly bounds: IAutoMovieWorldBounds;
  readonly locator: AutoMovieGeometryEnvironment.IRoomLocator;
  readonly enclosed: boolean;
  readonly volumeCubicMeters: number;
  readonly surfaceSquareMeters: number;
  readonly reverberationTimeSeconds: number;
  readonly criticalDistanceSquared: number;
}

/**
 * Prepare Geometry room acoustics and spatial containment lazily per compiled
 * environment so Film sound events take their room response directly from the
 * place (#8835 G5) and derive exact energy-weighted, multi-room per-band
 * cross-room / outdoor transmission from actual wall openings and live staged
 * door apertures (#8846 G6).
 */
export function preparePlaceAcoustics(
  environment: IAutoMovieCompiledEnvironment,
  readRoomFaces: (spaceId: string) => readonly IAutoMovieEnvironmentRoomFace[] | null,
  onRegionPrepared?: (spaceId: string) => void,
  options?: preparePlaceAcoustics.IOptions,
): preparePlaceAcoustics.IHandle | null {
  if (environment.spaces.length === 0) return null;

  const spacesById: Map<string, IAutoMovieEnvironment.ISpace> = new Map();
  const knownPaths: Map<string, readonly [string, ...string[]]> = new Map();
  const spaceOrder: Map<string, number> = new Map();
  for (let i: number = 0; i < environment.spaces.length; ++i) {
    const space = environment.spaces[i]!;
    spacesById.set(space.id, space);
    knownPaths.set(space.path.join("\0"), space.path);
    spaceOrder.set(space.id, i);
  }

  // Derive coarse spatial bounds from optional caller bounds or placement bounds
  // without calling `readRoomFaces`, enabling O(1) lazy room loading.
  const coarseBounds: Map<string, IAutoMovieWorldBounds> = new Map();
  if (options?.spaceBounds !== undefined) {
    for (const [id, bounds] of options.spaceBounds.entries()) {
      coarseBounds.set(id, bounds);
    }
  }
  for (const p of environment.placements) {
    if (p.bounds === null) continue;
    for (let depth: number = p.path.length; depth >= 1; --depth) {
      const key: string = p.path.slice(0, depth).join("\0");
      if (!knownPaths.has(key)) continue;
      for (const space of environment.spaces) {
        if (space.path.join("\0") !== key) continue;
        if (options?.spaceBounds?.has(space.id)) break;
        const prev = coarseBounds.get(space.id);
        coarseBounds.set(
          space.id,
          prev === undefined ? p.bounds : unionBounds(prev, p.bounds),
        );
        break;
      }
      break;
    }
  }

  const unboundedSpaceIds: string[] = [];
  for (const space of environment.spaces) {
    if (!coarseBounds.has(space.id)) {
      unboundedSpaceIds.push(space.id);
    }
  }

  const loadedSpaces: Set<string> = new Set();
  const preparedRooms: Map<string, IPreparedPlaceRoom> = new Map();
  const adjacency: Map<string, IAcousticEdge[]> = new Map();
  let nextEdgeOrder: number = 0;
  let allLoaded: boolean = false;
  let stageHasEnclosedRoom: boolean | undefined;

  function addEdge(edge: IAcousticEdge): void {
    let fromList = adjacency.get(edge.from);
    if (fromList === undefined) {
      fromList = [];
      adjacency.set(edge.from, fromList);
    }
    fromList.push(edge);
    if (edge.to !== edge.from) {
      const reverse: IAcousticEdge = {
        ...edge,
        from: edge.to,
        to: edge.from,
      };
      let toList = adjacency.get(edge.to);
      if (toList === undefined) {
        toList = [];
        adjacency.set(edge.to, toList);
      }
      toList.push(reverse);
    }
  }

  function resolveLossDb(
    kind: "hole" | "opening" | "wall",
    spaceId: string,
    targetId: string | null,
    faceId: string,
    faceMaterial: AutoMovieModelMaterial | null,
    opening?: IAutoMovieEnvironmentRoomFace.IOpening,
  ): { readonly lossDb: readonly [number, number, number]; readonly measured: boolean } {
    if (kind === "hole") return { lossDb: [0, 0, 0], measured: true };
    if (kind === "opening" && (opening === undefined || opening.fill.length === 0)) {
      return { lossDb: [0, 0, 0], measured: true };
    }
    const edgeDesc = {
      kind,
      spaceId,
      targetId,
      faceId,
      faceMaterial,
      opening,
    };
    const custom =
      options?.constructionLossDb?.(edgeDesc) ??
      resolveConstructionLossDb(edgeDesc);
    if (custom !== undefined && custom.length >= 3) {
      const d0 = custom[0]!;
      const d1 = custom[1]!;
      const d2 = custom[2]!;
      if (
        d0 >= 0 && d0 < Infinity &&
        d1 >= 0 && d1 < Infinity &&
        d2 >= 0 && d2 < Infinity
      ) {
        return { lossDb: [d0, d1, d2], measured: true };
      }
    }
    return {
      lossDb: kind === "opening" ? DEFAULT_DOOR_LOSS_DB : DEFAULT_WALL_LOSS_DB,
      measured: false,
    };
  }

  function ensureSpaceLoaded(spaceId: string): IPreparedPlaceRoom | null {
    if (loadedSpaces.has(spaceId)) {
      return preparedRooms.get(spaceId) ?? null;
    }
    loadedSpaces.add(spaceId);
    const space = spacesById.get(spaceId);
    if (space === undefined) return null;

    const faces: readonly IAutoMovieEnvironmentRoomFace[] | null =
      readRoomFaces(space.id);
    if (faces === null || faces.length === 0) return null;

    const meta = options?.regionMeta?.(space.id);
    const inside: readonly [string, ...string[]] | null = meta?.inside ?? null;
    const openSides = meta?.openSides;

    const bounds: IAutoMovieWorldBounds = boundsOfFaces(faces);
    coarseBounds.set(space.id, bounds);
    // Leave planOuter/planHoles/yRange unset on face-only descriptors so
    // Geometry's `prepareRegionContains` evaluates exact face geometry
    // (handling non-convex pillars with holes, pitched ceilings, rolled/
    // multipart rooms, joined tunnels, and open sides per #8895 & #9066).
    const region: AutoMovieGeometryEnvironment.IRoomRegionDescriptor = {
      spaceId: space.id,
      path: space.path,
      inside,
      bounds,
      faces,
      ...(space.frame !== undefined ? { frame: space.frame } : {}),
      ...(openSides !== undefined && openSides.length > 0 ? { openSides } : {}),
    };
    const locator: AutoMovieGeometryEnvironment.IRoomLocator =
      AutoMovieGeometryEnvironment.prepareRoomLocator(
        [region],
        onRegionPrepared,
      );
    const measured: AutoMovieGeometryEnvironment.IRoomAcousticsSummary | null =
      locator.measure(space.id);
    if (
      measured === null ||
      !measured.enclosed ||
      measured.volumeCubicMeters <= 0 ||
      measured.surfaceSquareMeters <= 0
    ) {
      return null;
    }

    const meanAbsorption: number = estimateMeanAbsorption(
      faces,
      measured.surfaceSquareMeters,
    );
    const clamped: number = Math.min(
      MAX_ABSORPTION,
      Math.max(MIN_ABSORPTION, meanAbsorption),
    );
    const reverberationTimeSeconds: number =
      (-24 * Math.LN10 * measured.volumeCubicMeters) /
      (SPEED_OF_SOUND *
        measured.surfaceSquareMeters *
        AutoMovieGeometryMath.log(1 - clamped));
    const criticalDistanceSquared: number =
      (24 * Math.LN10 * measured.volumeCubicMeters) /
      (16 * Math.PI * SPEED_OF_SOUND * reverberationTimeSeconds);

    // Collect horizontal footprints of floor/ceiling `holes` so interior pillar
    // return walls standing on a plan exclusion are never mistaken for exterior walls (#9066).
    const holeCornerKeys: Set<string> = new Set();
    for (const face of faces) {
      if (face.kind !== "floor" && face.kind !== "ceiling") continue;
      for (const hole of face.holes) {
        for (const p of hole) {
          holeCornerKeys.add(
            `${Math.round(p.x * 1e4)},${Math.round(p.z * 1e4)}`,
          );
        }
      }
    }
    function isPillarReturnWall(face: IAutoMovieEnvironmentRoomFace): boolean {
      if (
        face.kind !== "wall" ||
        face.behind !== null ||
        holeCornerKeys.size === 0 ||
        face.outline.length === 0
      ) {
        return false;
      }
      for (const p of face.outline) {
        const key: string = `${Math.round(p.x * 1e4)},${Math.round(p.z * 1e4)}`;
        if (!holeCornerKeys.has(key)) return false;
      }
      return true;
    }

    for (const face of faces) {
      // `face.holes` are plan exclusions (e.g. a walled pillar footprint whose
      // return walls appear as separate wall faces), never outdoor openings (#9066).
      for (const opening of face.openings) {
        const openingArea: number = areaOfPolygon(opening.outline);
        if (openingArea <= 0) continue;
        const restFilledArea: number = Math.min(
          openingArea,
          opening.fill.reduce(
            (sum: number, item): number => sum + Math.max(0, item.area),
            0,
          ),
        );
        const targetNode: string = opening.to ?? OUTDOOR_NODE;
        const resolved = resolveLossDb(
          "opening",
          space.id,
          opening.to,
          face.id,
          face.material,
          opening,
        );
        addEdge({
          order: nextEdgeOrder++,
          from: space.id,
          to: targetNode,
          kind: "opening",
          faceId: face.id,
          opening,
          openingArea,
          restFilledArea,
          lossDb: resolved.lossDb,
          measured: resolved.measured,
        });
      }
      if (face.kind === "wall" && !isPillarReturnWall(face)) {
        const targetNode: string = face.behind ?? OUTDOOR_NODE;
        const resolved = resolveLossDb(
          "wall",
          space.id,
          face.behind,
          face.id,
          face.material,
        );
        addEdge({
          order: nextEdgeOrder++,
          from: space.id,
          to: targetNode,
          kind: "wall",
          faceId: face.id,
          openingArea: 0,
          restFilledArea: 0,
          lossDb: resolved.lossDb,
          measured: resolved.measured,
        });
      }
    }

    const prepared: IPreparedPlaceRoom = {
      spaceId: space.id,
      path: space.path,
      inside,
      bounds,
      locator,
      enclosed: true,
      volumeCubicMeters: measured.volumeCubicMeters,
      surfaceSquareMeters: measured.surfaceSquareMeters,
      reverberationTimeSeconds,
      criticalDistanceSquared,
    };
    preparedRooms.set(space.id, prepared);
    stageHasEnclosedRoom = true;
    return prepared;
  }

  /**
   * Determine stably whether the compiled stage contains any enclosed room,
   * independent of which rooms prior events happened to visit (#9067).
   * Probes bounded spaces first and stops at the first enclosed room (O(1)).
   */
  function hasAnyEnclosedRoom(): boolean {
    if (stageHasEnclosedRoom !== undefined) return stageHasEnclosedRoom;
    if (preparedRooms.size > 0) {
      stageHasEnclosedRoom = true;
      return true;
    }
    for (const space of environment.spaces) {
      if (!coarseBounds.has(space.id) || loadedSpaces.has(space.id)) continue;
      if (ensureSpaceLoaded(space.id) !== null) {
        stageHasEnclosedRoom = true;
        return true;
      }
    }
    for (const space of environment.spaces) {
      if (loadedSpaces.has(space.id)) continue;
      if (ensureSpaceLoaded(space.id) !== null) {
        stageHasEnclosedRoom = true;
        return true;
      }
    }
    stageHasEnclosedRoom = preparedRooms.size > 0;
    return stageHasEnclosedRoom;
  }

  function ensureAllLoaded(): void {
    if (allLoaded) return;
    allLoaded = true;
    for (const space of environment.spaces) {
      ensureSpaceLoaded(space.id);
    }
  }

  /**
   * Locate the innermost enclosing room containing `point` while touching only
   * candidate spaces whose known bounds contain `point` (plus any unbounded
   * spaces loaded once on first demand).
   */
  function locateRoom(point: IAutoMovieVector3): IPreparedPlaceRoom | undefined {
    const candidates: IPreparedPlaceRoom[] = [];
    for (const space of environment.spaces) {
      const known = coarseBounds.get(space.id);
      if (known !== undefined) {
        if (!pointInBounds(point, known)) continue;
        const room = ensureSpaceLoaded(space.id);
        if (room !== null && room.locator.at(point)?.enclosed === true) {
          candidates.push(room);
        }
      }
    }
    if (unboundedSpaceIds.length > 0) {
      const remaining: string[] = unboundedSpaceIds.splice(0, unboundedSpaceIds.length);
      for (const spaceId of remaining) {
        const room = ensureSpaceLoaded(spaceId);
        if (
          room !== null &&
          pointInBounds(point, room.bounds) &&
          room.locator.at(point)?.enclosed === true
        ) {
          candidates.push(room);
        }
      }
    }
    if (candidates.length === 0) return undefined;
    if (candidates.length === 1) return candidates[0]!;
    // Inner `inside` regions take precedence over enclosing regions; ties keep declaration order.
    let best: IPreparedPlaceRoom = candidates[0]!;
    for (let i: number = 1; i < candidates.length; ++i) {
      const next = candidates[i]!;
      if (isInside(next, best)) {
        best = next;
      } else if (
        !isInside(best, next) &&
        (spaceOrder.get(next.spaceId) ?? 0) < (spaceOrder.get(best.spaceId) ?? 0)
      ) {
        best = next;
      }
    }
    return best;
  }

  const baseRevision: string = AutoMovieGeometryTextDigest.sha256(
    `place-eyring-v2|${environment.key}|${environment.spaces.map((s) => s.id).join(",")}`,
  );

  function edgeBandGain(
    edge: IAcousticEdge,
    bandIndex: number,
    dynamicFillScale: preparePlaceAcoustics.DynamicFillScale | undefined,
    dynamicScaleCache: Map<string, number>,
  ): number {
    if (edge.kind === "hole") return 1;
    const lossDb: number = edge.lossDb[bandIndex]!;
    const solidPower: number = powBinary64(10, -lossDb / 10);
    if (edge.kind === "wall") {
      return Math.sqrt(solidPower);
    }
    let scale: number = 1;
    if (
      dynamicFillScale !== undefined &&
      edge.opening !== undefined &&
      edge.opening.placement !== null &&
      edge.restFilledArea > 0
    ) {
      const key: string = `${edge.opening.placement}|${edge.opening.id}`;
      const cached = dynamicScaleCache.get(key);
      if (cached !== undefined) {
        scale = cached;
      } else {
        const raw: number = dynamicFillScale(
          edge.opening.placement,
          edge.opening,
        );
        scale = raw > 0 && raw < Infinity ? Math.min(1, raw) : 0;
        dynamicScaleCache.set(key, scale);
      }
    }
    const effectiveFill: number = Math.min(
      edge.openingArea,
      edge.restFilledArea * scale,
    );
    const fillFraction: number =
      edge.openingArea > 0 ? effectiveFill / edge.openingArea : 0;
    const power: number = (1 - fillFraction) + fillFraction * solidPower;
    return Math.sqrt(Math.max(0, Math.min(1, power)));
  }

  function strongestPathGainForBand(
    startNode: string,
    goalNode: string,
    bandIndex: number,
    dynamicFillScale: preparePlaceAcoustics.DynamicFillScale | undefined,
    dynamicScaleCache: Map<string, number>,
    unmeasuredRefs: Set<string>,
    lossTags: Set<string>,
  ): number {
    // Fallback direct solid-wall transmission ONLY when no real wall or opening
    // path connects `startNode` and `goalNode` (never override a higher-loss
    // declared material such as concrete 52 dB with the 35 dB fallback!).
    const fallbackGain: number = Math.sqrt(
      powBinary64(10, -DEFAULT_WALL_LOSS_DB[bandIndex]! / 10),
    );

    interface IState {
      readonly node: string;
      readonly cost: number;
      readonly hops: number;
      readonly maxOrder: number;
      readonly unmeasuredEdges: readonly string[];
      readonly lossSignatures: readonly string[];
    }

    const bestByNode: Map<string, IState> = new Map();
    const initial: IState = {
      node: startNode,
      cost: 0,
      hops: 0,
      maxOrder: -1,
      unmeasuredEdges: [],
      lossSignatures: [],
    };
    bestByNode.set(startNode, initial);
    const frontier: IState[] = [initial];

    function isBetter(a: IState, b: IState): boolean {
      const diff: number = a.cost - b.cost;
      if (diff < -1e-12) return true;
      if (diff > 1e-12) return false;
      if (a.hops !== b.hops) return a.hops < b.hops;
      return a.maxOrder < b.maxOrder;
    }

    let bestGoal: IState = {
      node: goalNode,
      cost: Infinity,
      hops: MAX_TRANSMISSION_HOPS + 1,
      maxOrder: Number.MAX_SAFE_INTEGER,
      unmeasuredEdges: [`wall:${startNode}->${goalNode}`],
      lossSignatures: [`fallback:${DEFAULT_WALL_LOSS_DB.join("/")}`],
    };

    while (frontier.length > 0) {
      let bestIdx: number = 0;
      for (let i: number = 1; i < frontier.length; ++i) {
        if (isBetter(frontier[i]!, frontier[bestIdx]!)) {
          bestIdx = i;
        }
      }
      const current: IState = frontier[bestIdx]!;
      frontier[bestIdx] = frontier[frontier.length - 1]!;
      frontier.pop();

      const recorded = bestByNode.get(current.node);
      if (recorded !== undefined && isBetter(recorded, current)) continue;
      if (current.cost > bestGoal.cost + 1e-12) break;

      if (current.node === goalNode) {
        if (isBetter(current, bestGoal)) bestGoal = current;
        continue;
      }
      if (current.hops >= MAX_TRANSMISSION_HOPS) continue;

      if (current.node !== OUTDOOR_NODE) {
        ensureSpaceLoaded(current.node);
      }
      const edges = adjacency.get(current.node);
      if (edges === undefined) continue;
      for (const edge of edges) {
        if (edge.to !== OUTDOOR_NODE) {
          ensureSpaceLoaded(edge.to);
        }
        const gain: number = edgeBandGain(
          edge,
          bandIndex,
          dynamicFillScale,
          dynamicScaleCache,
        );
        if (gain <= 0) continue;
        const stepCost: number =
          gain >= 1 ? 0 : -AutoMovieGeometryMath.log(Math.max(gain, 1e-12));
        const edgeTag: string = `${edge.faceId}:${edge.opening?.id ?? edge.kind}:${edge.lossDb.join("/")}`;
        const unmeasuredEdge: string | null =
          !edge.measured && gain < 1
            ? `${edge.kind}:${edge.faceId}${edge.opening ? `/${edge.opening.id}` : ""}`
            : null;
        const candidate: IState = {
          node: edge.to,
          cost: current.cost + stepCost,
          hops: current.hops + 1,
          maxOrder: Math.max(current.maxOrder, edge.order),
          unmeasuredEdges:
            unmeasuredEdge === null
              ? current.unmeasuredEdges
              : [...current.unmeasuredEdges, unmeasuredEdge],
          lossSignatures: [...current.lossSignatures, edgeTag],
        };
        if (candidate.cost > bestGoal.cost + 1e-12) continue;
        const existing = bestByNode.get(edge.to);
        if (existing === undefined || isBetter(candidate, existing)) {
          bestByNode.set(edge.to, candidate);
          frontier.push(candidate);
        }
      }
    }

    for (const ref of bestGoal.unmeasuredEdges) unmeasuredRefs.add(ref);
    for (const sig of bestGoal.lossSignatures) lossTags.add(sig);

    if (bestGoal.hops > MAX_TRANSMISSION_HOPS) {
      return fallbackGain;
    }
    return bestGoal.cost <= 1e-12
      ? 1
      : AutoMovieGeometryMath.exp(-bestGoal.cost);
  }

  function resolveCore(
    emitter: IAutoMovieVector3,
    listener: IAutoMovieVector3,
    distanceMeters: number,
    referenceMeters: number,
    dynamicFillScale: preparePlaceAcoustics.DynamicFillScale | undefined,
    nullWhenNoRooms: boolean,
  ): IAutoMovieProductionAcousticResponse | null {
    const sourceRoom: IPreparedPlaceRoom | undefined = locateRoom(emitter);
    const listenerRoom: IPreparedPlaceRoom | undefined = locateRoom(listener);

    if (sourceRoom === undefined && listenerRoom === undefined) {
      if (nullWhenNoRooms && !hasAnyEnclosedRoom()) {
        return null;
      }
      const inputRevision: string = digestResolveInputs(
        baseRevision,
        "outdoor",
        OUTDOOR_NODE,
        OUTDOOR_NODE,
        emitter,
        listener,
        distanceMeters,
        referenceMeters,
        undefined,
      );
      return {
        success: true,
        value: {
          type: "available",
          path: "outdoor",
          profile: "place-eyring-v1",
          inputRevision,
          reverberationTimeSeconds: null,
          directToDiffuseRatio: null,
          transmissionGain: null,
        },
      };
    }

    if (
      sourceRoom !== undefined &&
      listenerRoom !== undefined &&
      sourceRoom.spaceId === listenerRoom.spaceId
    ) {
      const ref: number =
        referenceMeters > 0 && referenceMeters < Infinity ? referenceMeters : 1;
      const effectiveDistance: number = Math.max(distanceMeters, ref, 1e-3);
      const directToDiffuseRatio: number =
        sourceRoom.criticalDistanceSquared /
        (effectiveDistance * effectiveDistance);
      const inputRevision: string = digestResolveInputs(
        baseRevision,
        "same-room",
        sourceRoom.spaceId,
        listenerRoom.spaceId,
        emitter,
        listener,
        distanceMeters,
        ref,
        undefined,
      );
      return {
        success: true,
        value: {
          type: "available",
          path: "same-room",
          profile: "place-eyring-v1",
          inputRevision,
          reverberationTimeSeconds: sourceRoom.reverberationTimeSeconds,
          directToDiffuseRatio,
          transmissionGain: null,
          room: {
            volumeCubicMeters: sourceRoom.volumeCubicMeters,
            surfaceSquareMeters: sourceRoom.surfaceSquareMeters,
          },
        },
      };
    }

    const startNode: string = sourceRoom?.spaceId ?? OUTDOOR_NODE;
    const goalNode: string = listenerRoom?.spaceId ?? OUTDOOR_NODE;
    // Load connected neighbors reachable from both endpoints up to MAX_TRANSMISSION_HOPS
    // so one-way-declared openings work symmetrically without loading unrelated rooms.
    const seenReach: Set<string> = new Set([startNode, goalNode]);
    const queue: { readonly node: string; readonly depth: number }[] = [
      { node: startNode, depth: 0 },
      { node: goalNode, depth: 0 },
    ];
    for (let qIdx: number = 0; qIdx < queue.length; ++qIdx) {
      const item = queue[qIdx]!;
      if (item.depth >= MAX_TRANSMISSION_HOPS) continue;
      if (item.node !== OUTDOOR_NODE) ensureSpaceLoaded(item.node);
      for (const edge of adjacency.get(item.node) ?? []) {
        if (seenReach.has(edge.to)) continue;
        seenReach.add(edge.to);
        if (edge.to !== OUTDOOR_NODE) ensureSpaceLoaded(edge.to);
        queue.push({ node: edge.to, depth: item.depth + 1 });
      }
    }
    const dynamicScaleCache: Map<string, number> = new Map();
    const unmeasuredRefs: Set<string> = new Set();
    const lossTags: Set<string> = new Set();
    const bands: IAutoMovieProductionAcousticResponse.ITransmissionBand[] =
      TRANSMISSION_BANDS_HZ.map((hz, bandIndex) => ({
        hz,
        gain: strongestPathGainForBand(
          startNode,
          goalNode,
          bandIndex,
          dynamicFillScale,
          dynamicScaleCache,
          unmeasuredRefs,
          lossTags,
        ),
      }));
    const inputRevision: string = digestResolveInputs(
      baseRevision,
      "different-room",
      startNode,
      goalNode,
      emitter,
      listener,
      distanceMeters,
      referenceMeters,
      dynamicScaleCache,
      lossTags,
    );
    const warnings: IAutoMovieConstraintError[] = [...unmeasuredRefs]
      .sort((a, b) => AutoMovieGeometryText.compareCodeUnits(a, b))
      .map(
        (ref): IAutoMovieConstraintError => ({
          ...productionSoundFinding(
            "coverage",
            `$input.environment.acoustics[${JSON.stringify(ref)}]`,
            ref,
            "Measured physical construction material on every traversed partition or filled opening.",
            `Partition "${ref}" lacks a measured construction material, so fallback transmission loss was used.`,
            "Assign a physical material or measured density substance to the room wall or opening fill.",
          ),
          severity: "warning",
        }),
      );
    return {
      success: true,
      value: {
        type: "available",
        path: "different-room",
        profile: "place-eyring-v1",
        inputRevision,
        reverberationTimeSeconds: null,
        directToDiffuseRatio: null,
        transmissionGain: bands[1]!.gain,
        transmissionBands: bands,
      },
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  }

  return {
    get roomCount(): number {
      ensureAllLoaded();
      return preparedRooms.size;
    },
    resolve(
      emitter: IAutoMovieVector3,
      listener: IAutoMovieVector3,
      distanceMeters: number,
      referenceMeters: number = 1,
      dynamicFillScale?: preparePlaceAcoustics.DynamicFillScale,
    ): IAutoMovieProductionAcousticResponse {
      return resolveCore(
        emitter,
        listener,
        distanceMeters,
        referenceMeters,
        dynamicFillScale,
        false,
      )!;
    },
    resolveIfEnclosed(
      emitter: IAutoMovieVector3,
      listener: IAutoMovieVector3,
      distanceMeters: number,
      referenceMeters: number = 1,
      dynamicFillScale?: preparePlaceAcoustics.DynamicFillScale,
    ): IAutoMovieProductionAcousticResponse | null {
      return resolveCore(
        emitter,
        listener,
        distanceMeters,
        referenceMeters,
        dynamicFillScale,
        true,
      );
    },
  };
}

function fmtNum(n: number): string {
  return n === 0 ? "0" : String(n);
}

function fmtVec(v: IAutoMovieVector3): string {
  return `${fmtNum(v.x)},${fmtNum(v.y)},${fmtNum(v.z)}`;
}

function digestResolveInputs(
  baseRevision: string,
  path: string,
  sourceNode: string,
  listenerNode: string,
  emitter: IAutoMovieVector3,
  listener: IAutoMovieVector3,
  distanceMeters: number,
  referenceMeters: number,
  dynamicScaleCache: ReadonlyMap<string, number> | undefined,
  lossTags?: ReadonlySet<string>,
): string {
  let dynamicSig: string = "";
  if (dynamicScaleCache !== undefined && dynamicScaleCache.size > 0) {
    const entries = [...dynamicScaleCache.entries()].sort((a, b) =>
      AutoMovieGeometryText.compareCodeUnits(a[0], b[0]),
    );
    dynamicSig = entries
      .map(([k, v]): string => `${k}=${fmtNum(v)}`)
      .join(";");
  }
  let lossSig: string = "";
  if (lossTags !== undefined && lossTags.size > 0) {
    lossSig = [...lossTags]
      .sort((a, b) => AutoMovieGeometryText.compareCodeUnits(a, b))
      .join(";");
  }
  return AutoMovieGeometryTextDigest.sha256(
    `${baseRevision}|${path}|${sourceNode}|${listenerNode}|${fmtVec(emitter)}|${fmtVec(listener)}|${fmtNum(distanceMeters)}|${fmtNum(referenceMeters)}|${dynamicSig}|${lossSig}`,
  );
}

function pointInBounds(
  point: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
): boolean {
  return (
    point.x >= bounds.min.x &&
    point.x <= bounds.max.x &&
    point.y >= bounds.min.y &&
    point.y <= bounds.max.y &&
    point.z >= bounds.min.z &&
    point.z <= bounds.max.z
  );
}

function unionBounds(
  a: IAutoMovieWorldBounds,
  b: IAutoMovieWorldBounds,
): IAutoMovieWorldBounds {
  return {
    min: {
      x: Math.min(a.min.x, b.min.x),
      y: Math.min(a.min.y, b.min.y),
      z: Math.min(a.min.z, b.min.z),
    },
    max: {
      x: Math.max(a.max.x, b.max.x),
      y: Math.max(a.max.y, b.max.y),
      z: Math.max(a.max.z, b.max.z),
    },
  };
}

function isInside(
  child: IPreparedPlaceRoom,
  ancestor: IPreparedPlaceRoom,
): boolean {
  if (child.inside === null) return false;
  if (child.inside.length !== ancestor.path.length) return false;
  for (let i: number = 0; i < ancestor.path.length; ++i) {
    if (child.inside[i] !== ancestor.path[i]) return false;
  }
  return true;
}

function areaOfPolygon(outline: readonly IAutoMovieVector3[]): number {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (let i: number = 2; i < outline.length; ++i) {
    const turn: IAutoMovieVector3 = cross(
      subtract(outline[i - 1]!, outline[0]!),
      subtract(outline[i]!, outline[0]!),
    );
    x += turn.x;
    y += turn.y;
    z += turn.z;
  }
  return length({ x, y, z }) / 2;
}

function estimateMeanAbsorption(
  faces: readonly IAutoMovieEnvironmentRoomFace[],
  totalSurfaceSquareMeters: number,
): number {
  // `totalSurfaceSquareMeters` already uses net face area excluding `face.holes`
  // (e.g. a walled pillar footprint); only uncovered `face.openings` count as open area (#9066).
  let openArea: number = 0;
  for (const face of faces) {
    for (const opening of face.openings) {
      const openingArea: number = areaOfPolygon(opening.outline);
      const filledArea: number = opening.fill.reduce(
        (sum: number, item): number => sum + item.area,
        0,
      );
      if (openingArea > filledArea) {
        openArea += openingArea - filledArea;
      }
    }
  }
  const boundedOpen: number = Math.min(openArea, totalSurfaceSquareMeters);
  const solidArea: number = totalSurfaceSquareMeters - boundedOpen;
  return (
    (solidArea * DEFAULT_SURFACE_ABSORPTION + boundedOpen) /
    totalSurfaceSquareMeters
  );
}

function boundsOfFaces(
  faces: readonly IAutoMovieEnvironmentRoomFace[],
): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (const face of faces) {
    for (const p of face.outline) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      if (p.z > maxZ) maxZ = p.z;
    }
  }
  if (minX === Infinity) {
    return { min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } };
  }
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

export namespace preparePlaceAcoustics {
  /**
   * Optional dynamic aperture fill scale in `[0, 1]` for a staged placement
   * filling an opening at an event instant (`1` = rest closed fill, `0` = fully open).
   */
  export type DynamicFillScale = (
    placementId: string,
    opening: IAutoMovieEnvironmentRoomFace.IOpening,
  ) => number;

  /** Optional construction loss override, space bounds, and authoritative region metadata (#8846, #8895). */
  export interface IOptions {
    readonly spaceBounds?: ReadonlyMap<string, IAutoMovieWorldBounds>;
    readonly regionMeta?: (spaceId: string) =>
      | {
          readonly inside?: readonly [string, ...string[]] | null;
          readonly openSides?: AutoMovieGeometryEnvironment.IRoomRegionDescriptor["openSides"];
        }
      | undefined;
    readonly constructionLossDb?: (edge: {
      readonly kind: "opening" | "wall";
      readonly spaceId: string;
      readonly targetId: string | null;
      readonly faceId: string;
      readonly faceMaterial?: AutoMovieModelMaterial | null;
      readonly opening?: IAutoMovieEnvironmentRoomFace.IOpening;
    }) => readonly [number, number, number] | undefined;
  }

  /** Prepared place-acoustic room locator for one compiled environment. */
  export interface IHandle {
    readonly roomCount: number;
    resolve(
      emitter: IAutoMovieVector3,
      listener: IAutoMovieVector3,
      distanceMeters: number,
      referenceMeters?: number,
      dynamicFillScale?: DynamicFillScale,
    ): IAutoMovieProductionAcousticResponse;
    resolveIfEnclosed?(
      emitter: IAutoMovieVector3,
      listener: IAutoMovieVector3,
      distanceMeters: number,
      referenceMeters?: number,
      dynamicFillScale?: DynamicFillScale,
    ): IAutoMovieProductionAcousticResponse | null;
  }
}
