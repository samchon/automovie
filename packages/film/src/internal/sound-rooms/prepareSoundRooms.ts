import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionAcousticResponse,
  IAutoMovieProductionSoundPlan,
  IAutoMovieSoundRoom,
} from "@automovie/interface";

import type { IFacePlane } from "../early-reflections/IFacePlane";
import type { IRoomEchoes } from "../early-reflections/IRoomEchoes";
import { prepareRoomEchoes } from "../early-reflections/prepareRoomEchoes";
import type { ILateTail } from "../interior-acoustics/ILateTail";
import { meanFreeSeconds } from "../interior-acoustics/meanFreeSeconds";
import { prepareLateTail } from "../interior-acoustics/prepareLateTail";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ISoundRooms } from "./ISoundRooms";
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
  return {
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
      if (!room) return false;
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
    mix: (pcm): void => {
      const width: number = channels.length;
      const outputs: number = plan.channels;
      const frames: number = pcm.length / outputs;
      let samples: Float32Array<ArrayBuffer> | undefined;
      for (
        const { seconds, bands, size, sends } of
        [...[...rooms.values()].map((
        { bus },
      ): IBus => bus), ...responses.values()]
      ) {
        if (!sends.length) continue;
        if (samples) samples.fill(0);
        else samples = new Float32Array(frames * width);
        for (const send of sends) send(samples);
        let first: number = 0;
        while (first < samples.length && samples[first] === 0) ++first;
        if (first === samples.length) continue;
        let last: number = samples.length - 1;
        while (samples[last] === 0) --last;
        const start: number = Math.floor(first / width);
        const end: number = Math.floor(last / width);
        const tail: ILateTail = prepareLateTail(seconds, bands, plan.sampleRate, width, meanFreeSeconds(size, seconds));
        const wet: Float32Array<ArrayBuffer> = new Float32Array((Math.min(frames - 1, end + tail.frames) + 1 - start) * width);
        tail.add(samples.subarray(start * width), 0, end - start, wet, 1);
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
