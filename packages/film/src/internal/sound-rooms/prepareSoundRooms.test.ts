import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieProductionSoundCue, IAutoMovieProductionSoundEvent, IAutoMovieProductionSoundPlan, IAutoMovieSoundRoom,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { renderProductionSound } from "../sound-rendering/renderProductionSound";
import { createInteriorAcousticTestInputs } from "../test/engine/audio/createInteriorAcousticTestInputs";
import { prepareSoundRooms } from "./prepareSoundRooms";
import { roomOfEvent } from "./roomOfEvent";

const RATE: number = 48_000;
const room: IAutoMovieSoundRoom = {
  id: "kitchen", size: { volumeCubicMeters: 50, surfaceSquareMeters: 85 }, reverberationTimeSeconds: 0.2,
};
/** One second of film in stereo without a sound. */
const empty: IAutoMovieProductionSoundPlan = {
  version: 1, inputFingerprint: "plan", fps: 24, totalFrames: 24, sampleRate: RATE, channels: 2, events: [], cues: [], dialogue: [],
};
/** A click at the left, `metres` away, whose own level holds within 1 m. */
function click(metres: number, patch: Partial<IAutoMovieProductionSoundCue> = {}): IAutoMovieProductionSoundCue {
  return {
    id: "click", asset: "click.wav", startFrame: 0, durationFrames: 12, sourceOffsetFrame: 0, sourceDurationFrames: 12,
    gain: 0.1, fadeInFrames: 0, fadeOutFrames: 0, bus: "effects", seed: 1, room: "kitchen",
    place: { referenceMeters: 1, keys: [{ frame: 0, position: { x: -metres, y: 0, z: 0 } }] }, ...patch,
  };
}
function mix(patch: Partial<IAutoMovieProductionSoundPlan>): ReturnType<typeof renderProductionSound> {
  const recording: Float32Array = new Float32Array(RATE / 2);
  recording[0] = 1;
  return renderProductionSound({ plan: { ...empty, rooms: [room], ...patch }, assets: new Map([["click.wav", recording]]) });
}
function pcm(patch: Partial<IAutoMovieProductionSoundPlan>): Float32Array<ArrayBufferLike> {
  const result: ReturnType<typeof renderProductionSound> = mix(patch);
  assert.ok(result.success);
  return result.value.pcm;
}

describe("rooms of a film", (): void => {
  // The direct click has the amplitude 0.1 √2 in the left channel. Its energy over
  // that of the reverberation is the square of the critical distance in metres,
  // 24 ln(10) V / (16 π c T), which is 0.80 m² here.
  test("gives a near and a far sound the same reverberation, at the level that the room's size sets", (): void => {
    const near: Float32Array<ArrayBufferLike> = pcm({ cues: [click(1)] });
    const far: Float32Array<ArrayBufferLike> = pcm({ cues: [click(4)] });
    assert.ok(nclose(near[0]!, 0.1 * Math.SQRT2, 1e-6));
    assert.ok(nclose(far[0]!, 0.025 * Math.SQRT2, 1e-6));
    assert.deepEqual(far.subarray(2), near.subarray(2));
    const energy: number = near.subarray(2).reduce((sum, value): number => sum + value * value, 0);
    const critical: number = 24 * Math.log(10) * 50 / (16 * Math.PI * SPEED_OF_SOUND * 0.2);
    // The level of a tail is reckoned as if all its delays held the same, within a decibel.
    assert.ok(Math.abs(10 * Math.log10(energy * critical / 0.02)) < 1);
    const louder: Float32Array<ArrayBufferLike> = pcm({ rooms: [{ ...room, gainDb: 20 }], cues: [click(1)] });
    assert.ok(nclose(louder[2000]!, near[2000]! * 10, 1e-6));
  });

  test("leaves a sound dry that names no room", (): void => {
    const { room: _room, ...dry }: IAutoMovieProductionSoundCue = click(1);
    assert.deepEqual(pcm({ cues: [dry] }), pcm({ rooms: [], cues: [dry] }));
    assert.ok(pcm({ cues: [dry] }).subarray(2).every((value): boolean => value === 0));
  });

  test("lets an event reverberate where it happens, and keeps the response it brings", (): void => {
    const [event]: IAutoMovieProductionSoundEvent[] = createInteriorAcousticTestInputs().soundPlan().events;
    const dry: Float32Array<ArrayBufferLike> = pcm({ rooms: [], events: [event!] });
    assert.notDeepEqual(pcm({ events: [event!] }), dry);
    assert.deepEqual(pcm({ events: [{ ...event!, sound: { room: null } }] }), dry);
    const outdoor = createInteriorAcousticTestInputs().response("outdoor", null, null, null);
    assert.deepEqual(pcm({ events: [{ ...event!, acousticResponse: outdoor }] }), dry);
    const hall: IAutoMovieSoundRoom = { ...room, id: "hall", startFrame: 5, endFrame: 10, shots: ["wide"] };
    function held(patch: Partial<IAutoMovieProductionSoundEvent>): string | null {
      return roomOfEvent({ ...event!, ...patch }, [hall, { ...room, shots: ["shot"] }]);
    }
    assert.equal(held({ shot: "wide", frame: 4 }), null);
    assert.equal(held({ shot: "wide", frame: 5 }), "hall");
    assert.equal(held({ shot: "wide", frame: 10 }), null);
    assert.equal(held({ shot: "shot", frame: 5 }), "kitchen");
    assert.equal(held({ shot: "shot", frame: 5, sound: { room: "hall" } }), "hall");
  });

  test("lets a line reverberate without a change of its level", (): void => {
    const speech: Float32Array = Float32Array.from({ length: RATE / 2 },
      (_: unknown, index: number): number => 0.1 * Math.sin((2 * Math.PI * 440 * index) / RATE));
    function spoken(named: { room?: string }): NonNullable<ReturnType<typeof renderProductionSound>["value"]> {
      const result: ReturnType<typeof renderProductionSound> = renderProductionSound({
        plan: { ...empty, rooms: [room], dialogue: [{ id: "l1", text: "hello", language: "en", startFrame: 0, endFrame: 12, ...named }] },
        dialogue: new Map([["l1", speech]]),
      });
      assert.ok(result.success);
      return result.value;
    }
    const dry = spoken({});
    const wet = spoken({ room: "kitchen" });
    assert.deepEqual(wet.loudness.lines, dry.loudness.lines);
    // The line ends at sample 24000. The room sounds on after it.
    assert.ok(dry.pcm.subarray(48_000, 50_000).every((value): boolean => value === 0));
    assert.ok(wet.pcm.subarray(48_000, 50_000).some((value): boolean => value !== 0));
  });

  test("names a room that is unknown, repeated or impossible", (): void => {
    function paths(patch: Partial<IAutoMovieProductionSoundPlan>): string[] {
      const result: ReturnType<typeof renderProductionSound> = mix(patch);
      return result.success ? [] : result.errors.map(({ path }): string => path!);
    }
    assert.deepEqual(paths({ cues: [click(1, { room: "cellar" })] }), ["$input.plan.cues[0].room"]);
    assert.deepEqual(paths({ rooms: [room, room] }), ["$input.plan.rooms[1].id"]);
    assert.deepEqual(paths({ rooms: [{ ...room, reverberationTimeSeconds: 0, startFrame: 9, endFrame: 9 }], cues: [click(1)] }),
      ["$input.plan.rooms[0].reverberationTimeSeconds", "$input.plan.rooms[0].endFrame"]);
    assert.deepEqual(paths({ rooms: [{ ...room, bands: [
      { hz: 500, reverberationTimeSeconds: 0.2 }, { hz: 250, reverberationTimeSeconds: 0.2 },
    ] }] }), ["$input.plan.rooms[0].bands"]);
    // 7000 dB is an amplitude of 10^350, which no number holds.
    assert.deepEqual(paths({ rooms: [{ ...room, gainDb: 7000 }], cues: [click(1)] }), ["$input.plan.rooms[0].gainDb"]);
    assert.deepEqual(paths({ rooms: [{ ...room, gainDb: 7000, bands: [] }] }),
      ["$input.plan.rooms[0].gainDb", "$input.plan.rooms[0].bands"]);
  });

  test("reuses validated room face planes once for echoes and skips plane retention for zero-order rooms", (): void => {
    for (const faceCount of [8, 16]) {
      let outlineReads: number = 0;
      const faces = Array.from({ length: faceCount }, (_, i) => {
        const angle0: number = (2 * Math.PI * i) / faceCount;
        const angle1: number = (2 * Math.PI * (i + 1)) / faceCount;
        const r: number = 5;
        const outline = [
          { x: r * Math.cos(angle1), y: 0, z: r * Math.sin(angle1) },
          { x: r * Math.cos(angle1), y: 3, z: r * Math.sin(angle1) },
          { x: r * Math.cos(angle0), y: 3, z: r * Math.sin(angle0) },
          { x: r * Math.cos(angle0), y: 0, z: r * Math.sin(angle0) },
        ];
        return {
          id: `wall-${i}`,
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
          get outline() {
            ++outlineReads;
            return outline;
          },
        };
      });
      const errors: Parameters<typeof prepareSoundRooms>[2] = [];
      const prepared = prepareSoundRooms(
        { ...empty, rooms: [{ ...room, id: "ring", reflections: 1, faces }] },
        [0, 1],
        errors,
      );
      assert.deepEqual(errors, []);
      assert.equal(outlineReads, faceCount);
      // Opening echoes reuses validated planes (prepareReflectors reads outline once for flattening/corners,
      // never a second facePlane construction; repeated echoes reuse the cached tracer with 0 extra reads).
      const first = prepared.echoes("ring", { x: 0, y: 1.5, z: 0 }, { x: 1, y: 1.5, z: 0 });
      assert.ok(first !== null && first.paths.length > 0);
      const readsAfterFirst: number = outlineReads;
      assert.equal(readsAfterFirst, 2 * faceCount);
      const second = prepared.echoes("ring", { x: 0, y: 1.5, z: 0 }, { x: -1, y: 1.5, z: 0 });
      assert.ok(second !== null && second.paths.length > 0);
      assert.equal(outlineReads, readsAfterFirst);

      // Zero-order room validates faces once, retains no planes, and returns null echoes.
      outlineReads = 0;
      const zero = prepareSoundRooms(
        { ...empty, rooms: [{ ...room, id: "dry-ring", reflections: 0, faces }] },
        [0, 1],
        errors,
      );
      assert.deepEqual(errors, []);
      assert.equal(outlineReads, faceCount);
      assert.equal(zero.echoes("dry-ring", { x: 0, y: 1.5, z: 0 }, { x: 1, y: 1.5, z: 0 }), null);
      assert.equal(outlineReads, faceCount);
    }
  });
});
