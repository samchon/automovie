import {
  AutoMovieGeometryEnvironment,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieDialogueSpeakerBinding,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieFilmLayer,
  IAutoMovieModelPlace,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
  IAutoMovieSoundRoom,
  IAutoMovieStagedSampleBody,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import type { resolveSoundSource } from "./resolveSoundSource";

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

/**
 * Prepare a real production-backed sound source sampler bound to actual staged
 * body paths, shot cameras across cuts, speaker actor sets, environment sites
 * (including riding placement deltas), and room regions during mix preparation (#8847).
 *
 * Works with zero sound events: every lookup reads directly from the compiled
 * production reader and caches per-(entryId, frame) reads for the lifetime of
 * the mix.
 */
export function prepareProductionSoundSampler(
  props: prepareProductionSoundSampler.IProps,
): resolveSoundSource.ISampler {
  const { production, frameRate, speakers = [], rooms = [] } = props;
  const plays = production.layout.entries.filter(
    (entry) => entry.type === "play",
  );
  const fps: number = frameRate.numerator / frameRate.denominator;

  const roomCenters: Map<string, IAutoMovieVector3> = new Map();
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
      roomCenters.set(room.id, { x: sx / count, y: sy / count, z: sz / count });
    }
  }
  const roomLocator =
    roomRegions.length > 0
      ? AutoMovieGeometryEnvironment.prepareRoomLocator(roomRegions)
      : null;

  const speakersByName: Map<string, IAutoMovieDialogueSpeakerBinding[]> =
    new Map();
  for (const binding of speakers) {
    const list = speakersByName.get(binding.speaker);
    if (list === undefined) speakersByName.set(binding.speaker, [binding]);
    else list.push(binding);
  }

  function frameToSecond(frame: number): number {
    return frame / fps;
  }

  /** Locate the active play span at `second` using binary search over sorted spans. */
  function playAtSecond(second: number): (typeof plays)[number] | undefined {
    let low: number = 0;
    let high: number = plays.length - 1;
    while (low <= high) {
      const mid: number = (low + high) >>> 1;
      const span = plays[mid]!;
      if (second < span.activeStart) {
        high = mid - 1;
      } else if (second >= span.activeEnd) {
        low = mid + 1;
      } else {
        return span;
      }
    }
    // Hold at the closing boundary when sampling the exact final frame.
    if (plays.length > 0) {
      const last = plays[plays.length - 1]!;
      if (second >= last.activeStart && second <= last.activeEnd) return last;
    }
    return undefined;
  }

  const cameraCache: Map<string, IAutoMovieRigidTransform> = new Map();
  const stagedCache: Map<
    string,
    ReturnType<IAutoMovieProductionReader["layerStaged"]>["value"]
  > = new Map();
  const layerCache: Map<string, IAutoMovieFilmLayer | null> = new Map();

  function readCamera(
    entryId: string,
    frame: number,
    second: number,
  ): IAutoMovieRigidTransform {
    const key: string = `${entryId}@${frame}`;
    const cached = cameraCache.get(key);
    if (cached !== undefined) return cached;
    const read = production.layerCamera(entryId, second);
    const listener: IAutoMovieRigidTransform =
      read.success && read.value !== null
        ? {
            position: read.value.camera.position,
            rotation: read.value.camera.rotation,
          }
        : {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          };
    cameraCache.set(key, listener);
    return listener;
  }

  function readStaged(
    entryId: string,
    frame: number,
    second: number,
  ): ReturnType<IAutoMovieProductionReader["layerStaged"]>["value"] {
    const key: string = `${entryId}@${frame}`;
    if (stagedCache.has(key)) return stagedCache.get(key) ?? null;
    const read = production.layerStaged(entryId, second);
    const value = read.success ? read.value : null;
    stagedCache.set(key, value);
    return value;
  }

  function readLayer(
    entryId: string,
    frame: number,
    second: number,
  ): IAutoMovieFilmLayer | null {
    const key: string = `${entryId}@${frame}`;
    if (layerCache.has(key)) return layerCache.get(key) ?? null;
    const read = production.layer(entryId, second);
    const value = read.success ? read.value : null;
    layerCache.set(key, value);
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
    const idx: number = staged.motion.bodies.findIndex(
      (b): boolean => b.id === bodyId,
    );
    if (idx < 0) return null;
    const state: IAutoMovieStagedSampleBody | undefined =
      staged.sample.bodies[idx];
    if (state === undefined || state.type !== "present") return null;
    return AutoMovieKinematicsStagedSampling.linkFrame(state, 0).position;
  }

  function sitePosition(
    layer: IAutoMovieFilmLayer,
    path: readonly [string, ...string[]],
  ): IAutoMovieVector3 | null {
    const joined: string = path.join("/");
    const placementId: string = path[0];
    const affordanceId: string | undefined =
      path.length > 1 ? path[path.length - 1] : undefined;
    const placements = layer.view.environment?.placements ?? [];
    const placement = placements.find(
      (p): boolean => p.id === placementId || p.id === joined,
    );
    if (placement === undefined) return null;
    const delta: IAutoMovieRigidTransform | undefined =
      layer.view.ridingPlacementDeltas?.[placement.id];
    const worldFrame: IAutoMovieRigidTransform =
      delta === undefined
        ? placement.frame
        : AutoMovieGeometryRigidTransform.prepareCompose(delta)(placement.frame);
    if (affordanceId !== undefined && placement.id === placementId) {
      const draw = layer.view.draws.find(
        (d): boolean => d.placement === placement.id,
      );
      const site: IAutoMovieModelPlace | undefined =
        draw?.model.affordances?.find((a): boolean => a.id === affordanceId);
      if (site !== undefined) {
        return AutoMovieGeometryRigidTransform.prepareCompose(worldFrame)({
          position: site.frame.translation,
          rotation: site.frame.rotation,
        }).position;
      }
    }
    return worldFrame.position;
  }

  const cutBoundaryFrames: readonly number[] = plays
    .slice(1)
    .map((span): number => Math.round(span.activeStart * fps))
    .filter((frame, i, all): boolean => i === 0 || frame !== all[i - 1]);

  return {
    cutFrames(startFrame: number, endFrame: number): readonly number[] {
      const inside: number[] = [];
      for (const cut of cutBoundaryFrames) {
        if (cut > startFrame && cut < endFrame) inside.push(cut);
      }
      return inside;
    },

    listenerAt(frame: number): IAutoMovieRigidTransform {
      const second: number = frameToSecond(frame);
      const span = playAtSecond(second);
      if (span === undefined) {
        return {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        };
      }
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
      const span = playAtSecond(second);
      if (span === undefined) return null;
      const staged = readStaged(span.entryId, frame, second);
      if (staged === null) return null;

      const joined: string = path.join("/");
      const leaf: string = path[path.length - 1]!;
      const activeBindings: readonly IAutoMovieDialogueSpeakerBinding[] = (
        speakersByName.get(joined) ??
        speakersByName.get(leaf) ??
        []
      ).filter(
        (b): boolean =>
          (b.startFrame === undefined || frame >= b.startFrame) &&
          (b.endFrame === undefined || frame < b.endFrame),
      );

      const candidates: resolveSoundSource.IActorSample[] = [];
      const seenIds: Set<string> = new Set();
      if (activeBindings.length > 0) {
        for (const binding of activeBindings) {
          if (seenIds.has(binding.actor)) continue;
          const pos = bodyPosition(staged, binding.actor);
          if (pos !== null) {
            seenIds.add(binding.actor);
            candidates.push({ id: binding.actor, position: pos });
          }
        }
      } else {
        const directJoined = bodyPosition(staged, joined);
        if (directJoined !== null) {
          candidates.push({ id: joined, position: directJoined });
        } else if (leaf !== joined) {
          const directLeaf = bodyPosition(staged, leaf);
          if (directLeaf !== null) {
            candidates.push({ id: leaf, position: directLeaf });
          }
        }
      }

      if (candidates.length === 0) return null;
      const room: string | undefined = roomAtPoint(candidates[0]!.position);
      return {
        candidates,
        ...(room === undefined ? {} : { room }),
      };
    },

    siteAt(
      path: readonly [string, ...string[]],
      frame: number,
    ): { readonly position: IAutoMovieVector3; readonly room?: string } | null {
      const second: number = frameToSecond(frame);
      const span = playAtSecond(second);
      if (span === undefined) return null;
      const layer = readLayer(span.entryId, frame, second);
      if (layer === null) return null;
      const pos = sitePosition(layer, path);
      if (pos === null) return null;
      const room: string | undefined = roomAtPoint(pos);
      return {
        position: pos,
        ...(room === undefined ? {} : { room }),
      };
    },

    regionAt(
      path: readonly [string, ...string[]],
    ): { readonly center: IAutoMovieVector3; readonly room?: string } | null {
      const joined: string = path.join("/");
      const leaf: string = path[path.length - 1]!;
      const center = roomCenters.get(joined) ?? roomCenters.get(leaf);
      if (center === undefined) return null;
      const roomId: string = roomCenters.has(joined) ? joined : leaf;
      return { center, room: roomId };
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
