import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieFilmLayer,
  IAutoMovieModelPlace,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
  IAutoMovieSoundRoom,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import type { IRatio } from "../edit-clock/IRatio";
import { frameIndex } from "../edit-clock/frameIndex";
import { frameTime } from "../edit-clock/frameTime";
import { orderTime } from "../edit-clock/orderTime";
import { ProductionReader } from "../reader/ProductionReader";
import type { resolveSoundSource } from "./resolveSoundSource";

/** Bounded LRU limits for per-frame read caches so memory stays O(1) across long films (#9071). */
const MAX_RETAINED_LAYERS: number = 4;
const MAX_RETAINED_SAMPLES: number = 16;

interface IPlacementsIndex {
  readonly placementsByPath: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>;
  readonly placementsById: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>;
}

interface ILayerIndex {
  readonly placementsByPath: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>;
  readonly placementsById: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement>;
  readonly affordancesByPlacement: ReadonlyMap<
    string,
    ReadonlyMap<string, IAutoMovieModelPlace>
  >;
  readonly spacesByPath: ReadonlyMap<string, IAutoMovieEnvironment.ISpace>;
}

const EMPTY_PLACEMENTS_INDEX: IPlacementsIndex = {
  placementsByPath: new Map(),
  placementsById: new Map(),
};
const EMPTY_AFFORDANCES: ReadonlyMap<
  string,
  ReadonlyMap<string, IAutoMovieModelPlace>
> = new Map();
const EMPTY_SPACES: ReadonlyMap<string, IAutoMovieEnvironment.ISpace> =
  new Map();

function tupleKey(path: readonly string[]): string {
  return JSON.stringify(path);
}

function deriveFaceNormal(
  outline: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  if (outline.length < 3) return { x: 0, y: 1, z: 0 };
  const p0 = outline[0]!;
  const p1 = outline[1]!;
  const p2 = outline[2]!;
  const raw = AutoMovieGeometryVector3.cross(
    AutoMovieGeometryVector3.subtract(p1, p0),
    AutoMovieGeometryVector3.subtract(p2, p0),
  );
  const len: number = AutoMovieGeometryVector3.length(raw);
  if (len <= 0 || len === Infinity) return { x: 0, y: 1, z: 0 };
  return { x: raw.x / len, y: raw.y / len, z: raw.z / len };
}

function toEnvironmentRoomFace(
  face: NonNullable<IAutoMovieSoundRoom["faces"]>[number] &
    Partial<IAutoMovieEnvironmentRoomFace>,
): IAutoMovieEnvironmentRoomFace {
  const normal: IAutoMovieVector3 =
    face.normal ?? deriveFaceNormal(face.outline);
  const derivedKind: IAutoMovieEnvironmentRoomFace["kind"] =
    face.kind ??
    (Math.abs(normal.y) > 0.7 ? (normal.y >= 0 ? "floor" : "ceiling") : "wall");
  return {
    id: face.id,
    kind: derivedKind,
    outline: face.outline,
    holes: face.holes ?? [],
    openings: face.openings ?? [],
    normal,
    material: face.material ?? null,
    behind: face.behind ?? null,
  };
}

function boundsOfOutlines(
  faces: readonly { readonly outline: readonly IAutoMovieVector3[] }[],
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
  return {
    min: { x: minX, y: minY, z: minZ },
    max: { x: maxX, y: maxY, z: maxZ },
  };
}

function spaceWorldCenter(
  space: IAutoMovieEnvironment.ISpace,
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  roomCentersById: ReadonlyMap<string, IAutoMovieVector3>,
): IAutoMovieVector3 | null {
  if (space.frame !== undefined) {
    return space.frame.position;
  }
  const declaredCenter = roomCentersById.get(space.id);
  if (declaredCenter !== undefined) {
    return declaredCenter;
  }
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  let count: number = 0;
  const prefixLen: number = space.path.length;
  for (const p of placements) {
    if (p.path.length < prefixLen) continue;
    let matches: boolean = true;
    for (let i: number = 0; i < prefixLen; ++i) {
      if (p.path[i] !== space.path[i]) {
        matches = false;
        break;
      }
    }
    if (!matches) continue;
    const mid: IAutoMovieVector3 =
      p.bounds !== null
        ? {
            x: (p.bounds.min.x + p.bounds.max.x) * 0.5,
            y: (p.bounds.min.y + p.bounds.max.y) * 0.5,
            z: (p.bounds.min.z + p.bounds.max.z) * 0.5,
          }
        : p.frame.position;
    sx += mid.x;
    sy += mid.y;
    sz += mid.z;
    ++count;
  }
  if (count > 0) {
    return { x: sx / count, y: sy / count, z: sz / count };
  }
  return null;
}

function setBoundedCache<K, V>(
  cache: Map<K, V>,
  key: K,
  value: V,
  limit: number,
): void {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  if (cache.size > limit) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
}

function getBoundedCache<K, V>(cache: Map<K, V>, key: K): V | undefined {
  if (!cache.has(key)) return undefined;
  const value: V = cache.get(key)!;
  cache.delete(key);
  cache.set(key, value);
  return value;
}

function buildPlacementsIndex(
  placements: readonly IAutoMovieEnvironment.IPlacement[],
): IPlacementsIndex {
  const placementsByPath: Map<string, IAutoMovieEnvironment.IPlacement> =
    new Map();
  const placementsById: Map<string, IAutoMovieEnvironment.IPlacement> =
    new Map();
  for (const p of placements) {
    const key: string = tupleKey(p.path);
    if (!placementsByPath.has(key)) placementsByPath.set(key, p);
    if (!placementsById.has(p.id)) placementsById.set(p.id, p);
  }
  return { placementsByPath, placementsById };
}

function buildAffordancesIndex(
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
): ReadonlyMap<string, ReadonlyMap<string, IAutoMovieModelPlace>> {
  const affordancesByPlacement: Map<string, Map<string, IAutoMovieModelPlace>> =
    new Map();
  for (const draw of draws) {
    if (!draw.model.affordances?.length) continue;
    let map = affordancesByPlacement.get(draw.placement);
    if (map === undefined) {
      map = new Map();
      affordancesByPlacement.set(draw.placement, map);
    }
    for (const site of draw.model.affordances) {
      if (!map.has(site.id)) map.set(site.id, site);
    }
  }
  return affordancesByPlacement;
}

function buildSpacesIndex(
  spaces: readonly IAutoMovieEnvironment.ISpace[],
): ReadonlyMap<string, IAutoMovieEnvironment.ISpace> {
  const spacesByPath: Map<string, IAutoMovieEnvironment.ISpace> = new Map();
  for (const s of spaces) {
    const key: string = tupleKey(s.path);
    if (!spacesByPath.has(key)) spacesByPath.set(key, s);
  }
  return spacesByPath;
}

/**
 * Prepare a real production-backed sound source sampler bound to actual staged
 * body paths, shot cameras across cuts, speaker actor sets, segment-exact
 * environment sites, and active-stage regions during mix preparation (#8847).
 *
 * Uses canonical JSON path tuples so literal `/` or `%` inside a segment never
 * collides with multi-segment paths, returns `null` when a named affordance is
 * missing (never silently falling back to placement center), resolves active
 * moving regions from `layer.view.environment.spaces` at `frame` before falling
 * back to exact declared `plan.rooms` ids (never inventing a region by leaf
 * name), and evaluates room membership per candidate / selected point.
 */
export function prepareProductionSoundSampler(
  props: prepareProductionSoundSampler.IProps,
): resolveSoundSource.ISampler {
  const { production, frameRate, speakers = [], rooms = [] } = props;
  const reader = production instanceof ProductionReader ? production : undefined;
  const edit = reader?.bound.edit;
  const sameGrid = edit && edit.display.rate.numerator === frameRate.numerator &&
    edit.display.rate.denominator === frameRate.denominator;
  function instant(frame: number): IRatio {
    return (sameGrid ? edit?.boundaries.get(frame) : undefined) ?? frameTime(frame, frameRate);
  }
  function boundary(time: IRatio): number {
    const frame = frameIndex(time, frameRate, "ceiling");
    if (frame === null) return Infinity;
    if (sameGrid && frame > 0 && edit?.boundaries.has(frame - 1) &&
        orderTime(instant(frame - 1), time) >= 0n) return frame - 1;
    return sameGrid && edit?.boundaries.has(frame) && orderTime(instant(frame), time) < 0n
      ? frame + 1 : frame;
  }
  function displayedBoundary(second: number): number {
    const frame = Math.round((second * frameRate.numerator) / frameRate.denominator);
    return frameToSecond(frame) < second ? frame + 1 : frame;
  }
  // Transition handles may overlap. Only the central edit owns each sound frame.
  const plays = edit
    ? edit.spans.filter(({ entry }) => entry.type === "play").map(({ entry, start, end }) => ({
        entryId: entry.entryId, start: boundary(start), end: boundary(end),
      }))
    : production.layout.entries.filter((entry) => entry.type === "play").map((entry) => ({
        entryId: entry.entryId,
        start: displayedBoundary(entry.start ?? entry.activeStart),
        end: displayedBoundary(entry.end ?? entry.activeEnd),
      }));

  const roomCentersById: Map<string, IAutoMovieVector3> = new Map();
  const roomRegions: AutoMovieGeometryEnvironment.IRoomRegionDescriptor[] = [];
  for (const room of rooms) {
    if (!room.faces || room.faces.length === 0) continue;
    const roomFaces: IAutoMovieEnvironmentRoomFace[] = room.faces.map(
      (face): IAutoMovieEnvironmentRoomFace => toEnvironmentRoomFace(face),
    );
    roomRegions.push({
      spaceId: room.id,
      path: [room.id],
      inside: null,
      bounds: boundsOfOutlines(room.faces),
      faces: roomFaces,
    });
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    let count: number = 0;
    for (const face of room.faces) {
      for (const p of face.outline) {
        sx += p.x;
        sy += p.y;
        sz += p.z;
        ++count;
      }
    }
    if (count > 0) {
      roomCentersById.set(room.id, {
        x: sx / count,
        y: sy / count,
        z: sz / count,
      });
    }
  }
  const roomLocator =
    roomRegions.length > 0
      ? AutoMovieGeometryEnvironment.prepareRoomLocator(roomRegions)
      : null;

  const speakersByName: Map<string, IAutoMovieDialogueSpeakerBinding[]> =
    new Map();
  for (const binding of speakers) {
    const { speaker } = binding;
    const list = speakersByName.get(speaker);
    if (list === undefined) speakersByName.set(speaker, [binding]);
    else list.push(binding);
  }
  const disjoint = new Set<string>();
  for (const [name, group] of speakersByName)
    if (group.every((binding, i) => !i ||
      (group[i - 1]!.endFrame ?? Infinity) <= (binding.startFrame ?? 0)))
      disjoint.add(name);

  function actors(name: string, frame: number): string[] {
    const group = speakersByName.get(name);
    if (!group) return [];
    if (disjoint.has(name)) {
      let low = 0;
      let high = group.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if ((group[mid]!.endFrame ?? Infinity) <= frame) low = mid + 1;
        else high = mid;
      }
      const binding = group[low];
      return binding && (binding.startFrame ?? 0) <= frame ? [binding.actor] : [];
    }
    const active = new Set<string>();
    for (const binding of group)
      if ((binding.startFrame ?? 0) <= frame && frame < (binding.endFrame ?? Infinity))
        active.add(binding.actor);
    return [...active];
  }

  function frameToSecond(frame: number): number {
    return (frame * frameRate.denominator) / frameRate.numerator;
  }

  function playAtFrame(frame: number): (typeof plays)[number] | undefined {
    let low: number = 0;
    let high: number = plays.length - 1;
    while (low <= high) {
      const mid: number = (low + high) >>> 1;
      const span = plays[mid]!;
      if (frame < span.start) {
        high = mid - 1;
      } else if (frame >= span.end) {
        low = mid + 1;
      } else {
        return span;
      }
    }
    return undefined;
  }

  const cameraCache: Map<string, IAutoMovieRigidTransform | null> = new Map();
  const stagedCache: Map<
    string,
    ReturnType<IAutoMovieProductionReader["layerStaged"]>["value"]
  > = new Map();
  const layerCache: Map<
    string,
    { readonly layer: IAutoMovieFilmLayer; readonly index: ILayerIndex } | null
  > = new Map();

  // Share static table indexes by immutable reference identity lent by `publishView`
  // within this sampler's mix lifetime, keeping moving pose arrays separate (#9071).
  const placementsIndexCache: WeakMap<
    readonly IAutoMovieEnvironment.IPlacement[],
    IPlacementsIndex
  > = new WeakMap();
  const drawsIndexCache: WeakMap<
    readonly IAutoMovieCompilerEnvironment.IDraw[],
    ReadonlyMap<string, ReadonlyMap<string, IAutoMovieModelPlace>>
  > = new WeakMap();
  const spacesIndexCache: WeakMap<
    readonly IAutoMovieEnvironment.ISpace[],
    ReadonlyMap<string, IAutoMovieEnvironment.ISpace>
  > = new WeakMap();
  const bodyIndexCache: WeakMap<
    readonly IAutoMovieStagedMotion["bodies"][number][],
    ReadonlyMap<string, number>
  > = new WeakMap();

  function indexLayerCached(layer: IAutoMovieFilmLayer): ILayerIndex {
    const placements = layer.view.environment?.placements;
    let placementsIdx: IPlacementsIndex;
    if (placements === undefined || placements.length === 0) {
      placementsIdx = EMPTY_PLACEMENTS_INDEX;
    } else {
      const cached = placementsIndexCache.get(placements);
      if (cached !== undefined) {
        placementsIdx = cached;
      } else {
        placementsIdx = buildPlacementsIndex(placements);
        placementsIndexCache.set(placements, placementsIdx);
      }
    }

    const draws = layer.view.draws;
    let affordancesByPlacement: ReadonlyMap<
      string,
      ReadonlyMap<string, IAutoMovieModelPlace>
    >;
    if (draws === undefined || draws.length === 0) {
      affordancesByPlacement = EMPTY_AFFORDANCES;
    } else {
      const cached = drawsIndexCache.get(draws);
      if (cached !== undefined) {
        affordancesByPlacement = cached;
      } else {
        affordancesByPlacement = buildAffordancesIndex(draws);
        drawsIndexCache.set(draws, affordancesByPlacement);
      }
    }

    const spaces = layer.view.environment?.spaces;
    let spacesByPath: ReadonlyMap<string, IAutoMovieEnvironment.ISpace>;
    if (spaces === undefined || spaces.length === 0) {
      spacesByPath = EMPTY_SPACES;
    } else {
      const cached = spacesIndexCache.get(spaces);
      if (cached !== undefined) {
        spacesByPath = cached;
      } else {
        spacesByPath = buildSpacesIndex(spaces);
        spacesIndexCache.set(spaces, spacesByPath);
      }
    }

    return {
      placementsByPath: placementsIdx.placementsByPath,
      placementsById: placementsIdx.placementsById,
      affordancesByPlacement,
      spacesByPath,
    };
  }

  function readCamera(
    entryId: string,
    frame: number,
    second: number,
  ): IAutoMovieRigidTransform | null {
    const key: string = `${entryId}@${frame}`;
    if (cameraCache.has(key)) {
      return getBoundedCache(cameraCache, key) ?? null;
    }
    const read = reader ? reader.layerCamera(entryId, instant(frame)) : production.layerCamera(entryId, second);
    const listener: IAutoMovieRigidTransform | null =
      read.success && read.value !== null
        ? {
            position: read.value.camera.position,
            rotation: read.value.camera.rotation,
          }
        : null;
    if (read.success) setBoundedCache(cameraCache, key, listener, MAX_RETAINED_SAMPLES);
    return listener;
  }

  function readStaged(
    entryId: string,
    frame: number,
    second: number,
    bodies: readonly string[],
  ): ReturnType<IAutoMovieProductionReader["layerStaged"]>["value"] {
    const key: string = `${entryId}@${frame}:${tupleKey(bodies)}`;
    if (stagedCache.has(key)) {
      return getBoundedCache(stagedCache, key) ?? null;
    }
    const read = reader ? reader.layerStaged(entryId, instant(frame), bodies) : production.layerStaged(entryId, second, bodies);
    const value = read.success ? read.value : null;
    if (read.success) setBoundedCache(stagedCache, key, value, MAX_RETAINED_SAMPLES);
    return value;
  }

  function readLayer(
    entryId: string,
    frame: number,
    second: number,
  ): { readonly layer: IAutoMovieFilmLayer; readonly index: ILayerIndex } | null {
    const key: string = `${entryId}@${frame}`;
    if (layerCache.has(key)) {
      return getBoundedCache(layerCache, key) ?? null;
    }
    const read = reader ? reader.layer(entryId, instant(frame)) : production.layer(entryId, second);
    const value =
      read.success && read.value !== null
        ? { layer: read.value, index: indexLayerCached(read.value) }
        : null;
    if (read.success) setBoundedCache(layerCache, key, value, MAX_RETAINED_LAYERS);
    return value;
  }

  function roomAtPoint(point: IAutoMovieVector3): string | undefined {
    const located = roomLocator?.at(point);
    return located ? located.spaceId : undefined;
  }

  function bodyPosition(
    staged: NonNullable<
      ReturnType<IAutoMovieProductionReader["layerStaged"]>["value"]
    >,
    bodyId: string,
  ): IAutoMovieVector3 | null {
    let byId = bodyIndexCache.get(staged.motion.bodies);
    if (byId === undefined) {
      const built: Map<string, number> = new Map();
      for (let i: number = 0; i < staged.motion.bodies.length; ++i) {
        built.set(staged.motion.bodies[i]!.id, i);
      }
      bodyIndexCache.set(staged.motion.bodies, built);
      byId = built;
    }
    const idx: number | undefined = byId.get(bodyId);
    if (idx === undefined) return null;
    const state: IAutoMovieStagedSampleBody | undefined =
      staged.sample.bodies[idx];
    if (state === undefined || state.type !== "present") return null;
    return AutoMovieKinematicsStagedSampling.linkFrame(state, 0).position;
  }

  function sitePosition(
    index: ILayerIndex,
    path: readonly [string, ...string[]],
  ): IAutoMovieVector3 | null {
    // 1. Exact occurrence path match (distinguishes literal `/` and `%` in single segments).
    const exactPlacement = index.placementsByPath.get(tupleKey(path));
    if (exactPlacement !== undefined) {
      return exactPlacement.frame.position;
    }

    // 2. Placement prefix + required named affordance (`[...placementPath, affordanceId]`).
    //    Never silently fall back to placement center when the named affordance is absent.
    if (path.length >= 2) {
      const prefix: readonly string[] = path.slice(0, -1);
      const affordanceId: string = path[path.length - 1]!;
      const parent =
        index.placementsByPath.get(tupleKey(prefix)) ??
        (prefix.length === 1 ? index.placementsById.get(prefix[0]!) : undefined);
      if (parent !== undefined) {
        const site: IAutoMovieModelPlace | undefined =
          index.affordancesByPlacement.get(parent.id)?.get(affordanceId);
        if (site === undefined) return null;
        return AutoMovieGeometryRigidTransform.prepareCompose(parent.frame)({
          position: site.frame.translation,
          rotation: site.frame.rotation,
        }).position;
      }
    }

    // 3. Single-segment id lookup only when `path.length === 1`.
    if (path.length === 1) {
      const byId = index.placementsById.get(path[0]);
      if (byId !== undefined) return byId.frame.position;
    }
    return null;
  }

  const cutBoundarySet: Set<number> = new Set();
  for (const span of plays) {
    cutBoundarySet.add(span.start);
    cutBoundarySet.add(span.end);
  }
  const cutBoundaryFrames: readonly number[] = [...cutBoundarySet].sort(
    (a, b): number => a - b,
  );

  return {
    cutFrames(startFrame: number, endFrame: number): readonly number[] {
      if (endFrame - startFrame <= 1 || cutBoundaryFrames.length === 0) {
        return [];
      }
      // Binary-search the first boundary strictly after `startFrame` and stop at `endFrame` (#9072).
      let low: number = 0;
      let high: number = cutBoundaryFrames.length;
      while (low < high) {
        const mid: number = (low + high) >>> 1;
        if (cutBoundaryFrames[mid]! <= startFrame) low = mid + 1;
        else high = mid;
      }
      const inside: number[] = [];
      for (let i: number = low; i < cutBoundaryFrames.length; ++i) {
        const cut: number = cutBoundaryFrames[i]!;
        if (cut >= endFrame) break;
        inside.push(cut);
      }
      return inside;
    },

    roomAt(point: IAutoMovieVector3): string | undefined {
      return roomAtPoint(point);
    },

    listenerAt(frame: number): IAutoMovieRigidTransform | null {
      const second: number = frameToSecond(frame);
      const span = playAtFrame(frame);
      if (span === undefined) return null;
      return readCamera(span.entryId, frame, second);
    },

    bodyAt(
      path: readonly [string, ...string[]],
      frame: number,
    ): {
      readonly candidates: readonly resolveSoundSource.IActorSample[];
      readonly room?: string;
    } | null {
      const second: number = frameToSecond(frame);
      const span = playAtFrame(frame);
      if (span === undefined) return null;

      // Exact speaker binding lookup: single-segment speaker name or exact canonical tuple.
      const wanted = actors(path.length === 1 ? path[0] : tupleKey(path), frame);
      if (!wanted.length && path.length === 1) wanted.push(path[0]);
      if (wanted.length === 0) return null;
      const staged = readStaged(span.entryId, frame, second, wanted);
      if (staged === null) return null;

      const candidates: resolveSoundSource.IActorSample[] = [];
      for (const id of wanted) {
        const position = bodyPosition(staged, id);
        if (!position) continue;
        const room = roomAtPoint(position);
        candidates.push({ id, position, ...(room === undefined ? {} : { room }) });
      }

      if (candidates.length === 0) return null;
      return { candidates };
    },

    siteAt(
      path: readonly [string, ...string[]],
      frame: number,
    ): { readonly position: IAutoMovieVector3; readonly room?: string } | null {
      const second: number = frameToSecond(frame);
      const span = playAtFrame(frame);
      if (span === undefined) return null;
      const loaded = readLayer(span.entryId, frame, second);
      if (loaded === null) return null;
      const pos = sitePosition(loaded.index, path);
      if (pos === null) return null;
      const room: string | undefined = roomAtPoint(pos);
      return {
        position: pos,
        ...(room === undefined ? {} : { room }),
      };
    },

    regionAt(
      path: readonly [string, ...string[]],
      frame: number,
    ): { readonly center: IAutoMovieVector3; readonly room?: string } | null {
      const second: number = frameToSecond(frame);
      const span = playAtFrame(frame);
      // 1. Active stage space lookup at `frame` (handles moving/carried regions with zero `plan.rooms`).
      if (span !== undefined) {
        const loaded = readLayer(span.entryId, frame, second);
        if (loaded !== null) {
          const activeSpace = loaded.index.spacesByPath.get(tupleKey(path));
          if (activeSpace !== undefined) {
            const center = spaceWorldCenter(
              activeSpace,
              loaded.layer.view.environment?.placements ?? [],
              roomCentersById,
            );
            if (center !== null) {
              const room: string | undefined =
                roomAtPoint(center) ??
                (roomCentersById.has(activeSpace.id)
                  ? activeSpace.id
                  : undefined);
              return {
                center,
                ...(room === undefined ? {} : { room }),
              };
            }
          }
        }
      }

      // 2. Exact declared `plan.rooms` match ONLY (never invent a region by leaf segment).
      if (path.length === 1) {
        const center = roomCentersById.get(path[0]);
        if (center !== undefined) {
          return { center, room: path[0] };
        }
      }
      return null;
    },
  };
}

export namespace prepareProductionSoundSampler {
  export interface IProps {
    readonly production: IAutoMovieProductionReader;
    readonly frameRate: IAutoMovieProductionFrameRate;
    readonly speakers?: readonly IAutoMovieDialogueSpeakerBinding[];
    readonly rooms?: readonly IAutoMovieSoundRoom[];
  }
}
