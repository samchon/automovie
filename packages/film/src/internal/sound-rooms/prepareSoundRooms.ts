import type {
  IAutoMovieConstraintError, IAutoMovieProductionSoundPlan, IAutoMovieSoundRoom,
} from "@automovie/interface";

import { applyInteriorAcousticResponse } from "../interior-acoustics/applyInteriorAcousticResponse";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ISoundRooms } from "./ISoundRooms";
import { roomSendGain } from "./roomSendGain";
import { soundRoomFindings } from "./soundRoomFindings";

/**
 * Prepare the rooms of a plan.
 *
 * Reverberation is linear, so the sounds of a room are summed first and
 * reverberate once. Its cost follows the time in which the room sounds, not the
 * number of its sounds.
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
  const rooms: Map<string, { readonly room: IAutoMovieSoundRoom | null; readonly sends: ((bus: Float32Array<ArrayBufferLike>) => void)[] }> = new Map();
  for (const [index, room] of (plan.rooms ?? []).entries()) {
    const path: string = `$input.plan.rooms[${index}]`;
    if (rooms.has(room.id)) {
      errors.push(productionSoundFinding("coverage", `${path}.id`, room.id, "A room id used once.",
        `The film declares the sound room "${room.id}" more than once.`, "Give each room its own id."));
      continue;
    }
    const faults: IAutoMovieConstraintError[] = soundRoomFindings(room, path, plan.totalFrames);
    errors.push(...faults);
    rooms.set(room.id, { room: faults.length ? null : room, sends: [] });
  }
  return {
    send: (id, path, referenceMeters, add): void => {
      if (id === undefined || id === null) return;
      const held = rooms.get(id);
      if (!held) {
        errors.push(productionSoundFinding("coverage", path, id, "The id of a room in the sound list's `rooms`.",
          `No sound room is called "${id}".`, "Declare the room, or name one that is declared."));
        return;
      }
      const { room, sends } = held;
      if (room) sends.push((bus): void => add(bus, roomSendGain(room, referenceMeters)));
    },
    mix: (pcm): void => {
      const width: number = channels.length;
      const outputs: number = plan.channels;
      const frames: number = pcm.length / outputs;
      let bus: Float32Array<ArrayBuffer> | undefined;
      for (const { room, sends } of rooms.values()) {
        if (!room || !sends.length) continue;
        if (bus) bus.fill(0);
        else bus = new Float32Array(frames * width);
        for (const send of sends) send(bus);
        let first: number = 0;
        while (first < bus.length && bus[first] === 0) ++first;
        if (first === bus.length) continue;
        let last: number = bus.length - 1;
        while (bus[last] === 0) --last;
        const start: number = Math.floor(first / width);
        const wet = applyInteriorAcousticResponse({
          samples: bus.subarray(start * width, (Math.floor(last / width) + 1) * width),
          channels: width,
          sampleRate: plan.sampleRate,
          response: { success: true, value: {
            type: "available", path: "same-room", profile: room.id, inputRevision: plan.inputFingerprint,
            reverberationTimeSeconds: room.reverberationTimeSeconds,
            // The sends already hold the level of the diffuse sound.
            directToDiffuseRatio: 1, transmissionGain: null, room: room.size,
            ...(room.bands ? { bands: room.bands } : {}),
          } },
        }, undefined, false);
        if (!wet.success) {
          errors.push(...wet.errors);
          continue;
        }
        const heard: number = Math.min(wet.value.length, (frames - start) * width);
        for (let index: number = 0; index < heard; ++index) {
          const at: number = (start + Math.floor(index / width)) * outputs + channels[index % width]!;
          pcm[at] = pcm[at]! + wet.value[index]!;
        }
      }
    },
  };
}
