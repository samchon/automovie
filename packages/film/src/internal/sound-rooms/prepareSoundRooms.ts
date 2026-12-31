import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryEnvironment,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieSoundRoom,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IFacePlane } from "../early-reflections/IFacePlane";
import { facePlane } from "../early-reflections/facePlane";
import type { IRoomEchoes } from "../early-reflections/IRoomEchoes";
import { prepareRoomEchoes } from "../early-reflections/prepareRoomEchoes";
import type { ILateTail } from "../interior-acoustics/ILateTail";
import { meanFreeSeconds } from "../interior-acoustics/meanFreeSeconds";
import { prepareLateTail } from "../interior-acoustics/prepareLateTail";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ISoundRooms } from "./ISoundRooms";
import { roomOfEvent } from "./roomOfEvent";
import { roomSendGain } from "./roomSendGain";
import { soundRoomFindings } from "./soundRoomFindings";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Prepare the rooms of a plan.
 *
 * Reverberation is linear, so the sounds of a room are summed first and
 * reverberate once, as on the shared send of a mixing desk. Its cost follows the
 * time in which the room sounds, not the number of its sounds. Events that bring
 * the same response share one such room as well.
 *
 * @param plan The plan whose rooms are prepared.
 * @param channels Channels of the mix that a room sounds from.
 * @param errors Receives a finding for each faulty room and each unknown one.
 */
export function prepareSoundRooms(
  plan: IAutoMovieProductionSoundPlan,
  channels: readonly number[],
  errors: IAutoMovieConstraintError[],
): ISoundRooms {
  const rooms: Map<
    string,
    {
      readonly room: IAutoMovieSoundRoom | null;
      readonly planes: readonly IFacePlane[];
      readonly bus: IBus;
    }
  > = new Map();
  const responses: Map<string, IBus> = new Map();
  const tracers: Map<IAutoMovieSoundRoom, ReturnType<typeof prepareRoomEchoes>> = new Map();
  for (const [index, room] of (plan.rooms ?? []).entries()) {
    const path: string = `$input.plan.rooms[${index}]`;
    if (rooms.has(room.id)) {
      errors.push(
        productionSoundFinding(
          "coverage",
          `${path}.id`,
          room.id,
          "A room id used once.",
          `The film declares the sound room "${room.id}" more than once.`,
          "Give each room its own id.",
        ),
      );
      continue;
    }
    const planes: IFacePlane[] | undefined =
      (room.reflections ?? 1) > 0 ? [] : undefined;
    const faults: IAutoMovieConstraintError[] = soundRoomFindings(
      room,
      path,
      plan.totalFrames,
      planes,
    );
    errors.push(...faults);
    rooms.set(room.id, {
      room: faults.length ? null : room,
      planes: faults.length || planes === undefined ? [] : planes,
      bus: {
        seconds: room.reverberationTimeSeconds,
        bands: room.bands,
        size: room.size,
        sends: [],
      },
    });
  }
  const declaredRooms: readonly IAutoMovieSoundRoom[] = plan.rooms ?? [];
  // The common sequence of nonoverlapping rooms has at most one candidate
  // at a frame. Overlaps still need the original declaration order.
  let disjoint: boolean | undefined;
  function candidates(frame: number): readonly IAutoMovieSoundRoom[] {
    if (declaredRooms.length < 2) return declaredRooms;
    if (disjoint === undefined) {
      let end = -Infinity;
      disjoint = true;
      for (const room of declaredRooms) {
        const start = room.startFrame ?? 0;
        const until = room.endFrame ?? Infinity;
        if (!(start >= end && start < until)) {
          disjoint = false;
          break;
        }
        end = until;
      }
    }
    if (!disjoint) return declaredRooms;
    let low = 0;
    let high = declaredRooms.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if ((declaredRooms[middle]!.endFrame ?? Infinity) <= frame)
        low = middle + 1;
      else high = middle;
    }
    const room = declaredRooms[low];
    return room && (room.startFrame ?? 0) <= frame ? [room] : [];
  }
  let locatorPrepared: boolean = false;
  const enclosedRegionsById: Map<
    string,
    AutoMovieGeometryEnvironment.IRoomRegionDescriptor
  > = new Map();
  const locatorByEligibleKey: Map<
    string,
    AutoMovieGeometryEnvironment.IRoomLocator
  > = new Map();
  function ensureSpatialRegions(): void {
    if (locatorPrepared) return;
    locatorPrepared = true;
    for (const [id, held] of rooms.entries()) {
      const candidate: IAutoMovieSoundRoom | null = held.room;
      if (
        candidate === null ||
        candidate.faces === undefined ||
        candidate.faces.length === 0
      ) {
        continue;
      }
      const geoFaces: IAutoMovieEnvironmentRoomFace[] = [];
      let allValid: boolean = true;
      for (let i: number = 0; i < candidate.faces.length; ++i) {
        const face = candidate.faces[i]!;
        const plane: IFacePlane | null =
          held.planes[i] ?? facePlane(face.outline);
        if (plane === null) {
          allValid = false;
          break;
        }
        geoFaces.push({
          id: face.id,
          kind: "wall",
          outline: face.outline,
          holes: [],
          openings: [],
          normal: plane.normal,
          material: null,
          behind: null,
        });
      }
      if (
        !allValid ||
        geoFaces.length === 0 ||
        !AutoMovieGeometryEnvironment.measureRoomFacesVolume(geoFaces).enclosed
      ) {
        continue;
      }
      enclosedRegionsById.set(id, {
        spaceId: id,
        path: [id],
        inside: null,
        bounds: boundsOfSoundFaces(geoFaces),
        faces: geoFaces,
      });
    }
  }
  function locatorForEligible(
    eligibleIds: readonly string[],
  ): AutoMovieGeometryEnvironment.IRoomLocator {
    const key: string = eligibleIds.join("\0");
    const cached = locatorByEligibleKey.get(key);
    if (cached !== undefined) return cached;
    const subset: AutoMovieGeometryEnvironment.IRoomRegionDescriptor[] = [];
    for (const id of eligibleIds) {
      const region = enclosedRegionsById.get(id);
      if (region !== undefined) subset.push(region);
    }
    const created: AutoMovieGeometryEnvironment.IRoomLocator =
      AutoMovieGeometryEnvironment.prepareRoomLocator(subset);
    locatorByEligibleKey.set(key, created);
    return created;
  }
  return {
    locate: (event: IAutoMovieProductionSoundEvent): string | null => {
      if (event.sound?.room !== undefined) return event.sound.room;
      const possible = candidates(event.frame);
      if (!possible.length) return null;
      ensureSpatialRegions();
      if (enclosedRegionsById.size === 0) {
        return roomOfEvent(event, possible);
      }
      const eligible: IAutoMovieSoundRoom[] = possible.filter(
        ({ startFrame = 0, endFrame = Infinity, shots }): boolean =>
          event.frame >= startFrame &&
          event.frame < endFrame &&
          (shots === undefined || shots.includes(event.shot)),
      );
      if (eligible.length === 0) return null;
      // Preserve declaration order among eligible enclosed rooms before resolving
      // spatial containment so ineligible overlapping rooms never mask eligible ones (#9068).
      const eligibleEnclosedIds: string[] = [];
      let firstNonEnclosed: string | null = null;
      for (const candidate of eligible) {
        if (enclosedRegionsById.has(candidate.id)) {
          eligibleEnclosedIds.push(candidate.id);
        } else if (firstNonEnclosed === null) {
          firstNonEnclosed = candidate.id;
        }
      }
      if (eligibleEnclosedIds.length === 0) return firstNonEnclosed;
      const eligibleLocator: AutoMovieGeometryEnvironment.IRoomLocator =
        locatorForEligible(eligibleEnclosedIds);
      const emitterHit = eligibleLocator.at(event.emitter);
      const listenerHit = eligibleLocator.at(event.listener);
      if (
        emitterHit !== null &&
        emitterHit.enclosed &&
        listenerHit !== null &&
        listenerHit.enclosed &&
        emitterHit.spaceId === listenerHit.spaceId
      ) {
        return emitterHit.spaceId;
      }
      if (emitterHit !== null || listenerHit !== null) {
        return null;
      }
      return firstNonEnclosed;
    },
    echoes: (id, source, listener): IRoomEchoes | null => {
      const held = id === null ? undefined : rooms.get(id);
      const room: IAutoMovieSoundRoom | null = held?.room ?? null;
      if (!room?.faces) return null;
      const trace: ReturnType<typeof prepareRoomEchoes> =
        tracers.get(room) ?? prepareRoomEchoes(room, held!.planes);
      tracers.set(room, trace);
      return trace(source, listener);
    },
    send: (id, path, referenceMeters, add, echoed = 0): boolean => {
      if (id === undefined || id === null) return false;
      const held = rooms.get(id);
      if (!held) {
        errors.push(productionSoundFinding("coverage", path, id, "The id of a room in the sound list's `rooms`.",
          `No sound room is called "${id}".`, "Declare the room, or name one that is declared."));
        return false;
      }
      const { room, bus: { sends } } = held;
      if (!room || !add) return false;
      // A sound meets a face once in each mean free time. The later reflections
      // start after those of the echoes, with the energy that is left.
      const passed: number = echoed * meanFreeSeconds(room.size, room.reverberationTimeSeconds);
      const gain: number = roomSendGain(room, referenceMeters) *
        (echoed ? powBinary64(10, (-3 * passed) / room.reverberationTimeSeconds) : 1);
      const later: number = Math.round(passed * plan.sampleRate) * channels.length;
      sends.push((bus): void => add(bus.subarray(later), gain));
      return true;
    },
    respond: (
      { reverberationTimeSeconds, directToDiffuseRatio, room, bands },
      add,
    ): void => {
      const key: string = JSON.stringify([reverberationTimeSeconds, room ?? null, bands ?? null]);
      const bus: IBus = responses.get(key) ?? { seconds: reverberationTimeSeconds!, bands, size: room, sends: [] };
      responses.set(key, bus);
      bus.sends.push((samples): void => add(samples, 1 / Math.sqrt(directToDiffuseRatio!)));
    },
    mix: (pcm, work): void => {
      const width: number = channels.length;
      const outputs: number = plan.channels;
      const frames: number = pcm.length / outputs;
      let samples: Float32Array<ArrayBuffer> | undefined;
      let releaseBus: (() => void) | undefined;
      try {
        for (
          const { seconds, bands, size, sends } of
          [...[...rooms.values()].map(({ bus }): IBus => bus), ...responses.values()]
        ) {
          if (!sends.length) continue;
          if (samples) {
            work?.debit("traversed", samples.byteLength);
            samples.fill(0);
          } else {
            releaseBus = work?.reserve(frames * width * Float32Array.BYTES_PER_ELEMENT);
            samples = new Float32Array(frames * width);
          }
          for (const send of sends) {
            work?.debit("operations");
            send(samples);
          }
          let first: number = 0;
          while (first < samples.length && samples[first] === 0) ++first;
          if (first === samples.length) continue;
          let last: number = samples.length - 1;
          while (samples[last] === 0) --last;
          const start: number = Math.floor(first / width);
          const end: number = Math.floor(last / width);
          const tail: ILateTail = prepareLateTail(seconds, bands, plan.sampleRate, width, meanFreeSeconds(size, seconds), work);
          const length: number = (Math.min(frames - 1, end + tail.frames) + 1 - start) * width;
          const releaseWet: (() => void) | undefined = work?.reserve(length * Float32Array.BYTES_PER_ELEMENT);
          try {
            const wet: Float32Array<ArrayBuffer> = new Float32Array(length);
            tail.add(samples.subarray(start * width), 0, end - start, wet, 1, work);
            work?.debit("operations", length);
            work?.debit("traversed", 3 * wet.byteLength);
            const wetFrames: number = wet.length / width;
            for (
              let frame: number = 0, wetBase: number = 0, outBase: number = start * outputs;
              frame < wetFrames;
              ++frame
            ) {
              for (let c: number = 0; c < width; ++c) {
                const at: number = outBase + channels[c]!;
                pcm[at] = pcm[at]! + wet[wetBase + c]!;
              }
              wetBase += width;
              outBase += outputs;
            }
          } finally {
            releaseWet?.();
          }
        }
      } finally {
        releaseBus?.();
      }
    },
  };
}

/** Sounds that reverberate together, and how. */
interface IBus {
  readonly seconds: number;
  readonly bands: readonly IAutoMovieProductionAcousticResponse.IBand[] | undefined;
  readonly size: IAutoMovieProductionAcousticResponse.IRoom | undefined;
  readonly sends: ((bus: Float32Array<ArrayBufferLike>) => void)[];
}

function boundsOfSoundFaces(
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
