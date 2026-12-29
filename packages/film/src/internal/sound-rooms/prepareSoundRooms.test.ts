import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieProductionSoundCue,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieSoundRoom,
  IAutoMovieSoundRoomFace,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { renderProductionSound } from "../sound-rendering/renderProductionSound";
import { createInteriorAcousticTestInputs } from "../test/engine/audio/createInteriorAcousticTestInputs";
import { preparePlaceAcoustics } from "./preparePlaceAcoustics";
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

  test("chooses enclosed rooms from Geometry room geometry and derives place Eyring decay across N and 2N events (#8835)", (): void => {
    function pt(x: number, y: number, z: number): IAutoMovieVector3 {
      return { x, y, z };
    }
    function boxFaces(
      prefix: string,
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      z0: number,
      z1: number,
      openTo: string | null = null,
    ): IAutoMovieEnvironmentRoomFace[] {
      return [
        {
          id: `${prefix}-west`,
          kind: "wall",
          outline: [pt(x0, y0, z0), pt(x0, y1, z0), pt(x0, y1, z1), pt(x0, y0, z1)],
          holes: [],
          openings: [],
          normal: pt(1, 0, 0),
          material: null,
          behind: null,
        },
        {
          id: `${prefix}-east`,
          kind: "wall",
          outline: [pt(x1, y0, z1), pt(x1, y1, z1), pt(x1, y1, z0), pt(x1, y0, z0)],
          holes: [],
          openings: openTo === null ? [] : [{
            id: `${prefix}-door`,
            outline: [pt(x1, y0, z0 + 1), pt(x1, y0 + 2, z0 + 1), pt(x1, y0 + 2, z0 + 2), pt(x1, y0, z0 + 2)],
            to: openTo,
            placement: null,
            fill: [],
          }],
          normal: pt(-1, 0, 0),
          material: null,
          behind: null,
        },
        {
          id: `${prefix}-north`,
          kind: "wall",
          outline: [pt(x1, y0, z0), pt(x1, y1, z0), pt(x0, y1, z0), pt(x0, y0, z0)],
          holes: [],
          openings: [],
          normal: pt(0, 0, 1),
          material: null,
          behind: null,
        },
        {
          id: `${prefix}-south`,
          kind: "wall",
          outline: [pt(x0, y0, z1), pt(x0, y1, z1), pt(x1, y1, z1), pt(x1, y0, z1)],
          holes: [],
          openings: [],
          normal: pt(0, 0, -1),
          material: null,
          behind: null,
        },
        {
          id: `${prefix}-floor`,
          kind: "floor",
          outline: [pt(x0, y0, z0), pt(x0, y0, z1), pt(x1, y0, z1), pt(x1, y0, z0)],
          holes: [],
          openings: [],
          normal: pt(0, 1, 0),
          material: null,
          behind: null,
        },
        {
          id: `${prefix}-ceiling`,
          kind: "ceiling",
          outline: [pt(x0, y1, z0), pt(x1, y1, z0), pt(x1, y1, z1), pt(x0, y1, z1)],
          holes: [],
          openings: [],
          normal: pt(0, -1, 0),
          material: null,
          behind: null,
        },
      ];
    }

    const smallEnvFaces: IAutoMovieEnvironmentRoomFace[] = boxFaces("small", 0, 5, 0, 5, 0, 5);
    const hallEnvFaces: IAutoMovieEnvironmentRoomFace[] = boxFaces("hall", 20, 32, 0, 6, 0, 10, "small");
    const toSoundFaces = (faces: readonly IAutoMovieEnvironmentRoomFace[]): IAutoMovieSoundRoomFace[] =>
      faces.map((f): IAutoMovieSoundRoomFace => ({
        id: f.id,
        outline: f.outline,
        absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
      }));

    // 1. Public AutoMovieFilmSound.renderProductionSound routes events by emitter & listener
    //    position to the exact enclosing room, keeps cross-room & outdoor events dry, and
    //    applies distinct decay tails for small vs large rooms in the same shot!
    const smallSoundRoom: IAutoMovieSoundRoom = {
      id: "small-cube",
      size: { volumeCubicMeters: 125, surfaceSquareMeters: 150 },
      reverberationTimeSeconds: 0.25,
      faces: toSoundFaces(smallEnvFaces),
      reflections: 0,
    };
    const hallSoundRoom: IAutoMovieSoundRoom = {
      id: "large-hall",
      size: { volumeCubicMeters: 720, surfaceSquareMeters: 504 },
      reverberationTimeSeconds: 1.2,
      faces: toSoundFaces(hallEnvFaces),
      reflections: 0,
    };
    const clickWav: Float32Array = new Float32Array(8);
    clickWav[0] = 1;
    function makeEventAt(
      id: string,
      emitter: IAutoMovieVector3,
      listener: IAutoMovieVector3,
    ): IAutoMovieProductionSoundEvent {
      return {
        id,
        shot: "shot",
        event: id,
        kind: "contact",
        frame: 0,
        timeSeconds: 0,
        emitter,
        listener,
        distanceMeters: 2,
        memberCount: 1,
        spreadRadiusMeters: 0,
        densityGain: 1,
        pan: 0,
        direction: pt(0, 0, -1),
        attenuation: 0.5,
        seed: 7,
        sound: { source: { type: "recording", asset: "click.wav" } },
      };
    }
    const mixWithRooms = (ev: IAutoMovieProductionSoundEvent): Float32Array<ArrayBufferLike> => {
      const rendered = AutoMovieFilmSound.renderProductionSound({
        plan: {
          ...empty,
          totalFrames: 48,
          rooms: [smallSoundRoom, hallSoundRoom],
          events: [ev],
        },
        assets: new Map([["click.wav", clickWav]]),
      });
      assert.ok(rendered.success);
      return rendered.value.pcm;
    };

    const inSmall = mixWithRooms(makeEventAt("s", pt(1.5, 1.5, 2.5), pt(3.5, 1.5, 2.5)));
    const inHall = mixWithRooms(makeEventAt("h", pt(22, 1.5, 5), pt(24, 1.5, 5)));
    const crossRoom = mixWithRooms(makeEventAt("x", pt(2, 1.5, 2.5), pt(24, 1.5, 5)));
    const outdoor = mixWithRooms(makeEventAt("o", pt(50, 1.5, 50), pt(52, 1.5, 50)));

    // Early tail (0.05 s .. 0.20 s): both enclosed rooms reverberate, cross-room & outdoor stay dry!
    // Late tail (0.50 s .. 1.00 s): large hall (T60 = 1.2 s) rings far longer than small cube (T60 = 0.25 s)!
    const energyBetween = (
      buf: Float32Array<ArrayBufferLike>,
      startSec: number,
      endSec: number,
    ): number =>
      buf
        .subarray(Math.round(startSec * RATE) * 2, Math.round(endSec * RATE) * 2)
        .reduce((sum, v): number => sum + v * v, 0);
    assert.ok(energyBetween(inSmall, 0.05, 0.2) > 0);
    assert.ok(energyBetween(inHall, 0.05, 0.2) > 0);
    assert.ok(energyBetween(inHall, 0.5, 1.0) > energyBetween(inSmall, 0.5, 1.0) * 5);
    assert.equal(energyBetween(crossRoom, 0.05, 1.0), 0);
    assert.equal(energyBetween(outdoor, 0.05, 1.0), 0);

    // 2. Compiled-environment place acoustics (preparePlaceAcoustics -> Geometry.prepareRoomLocator):
    //    prepares each room ONCE across N = 8 and 2N = 16 events, computes exact Gauss volume/surface
    //    (125 m³ / 150 m² for 5 m cube) and Eyring T60, distinguishes same-room vs different-room vs
    //    outdoor, and flows directly into public AutoMovieFilmSound.renderProductionSound!
    const compiledEnv: IAutoMovieCompiledEnvironment = {
      id: "building",
      key: "env-8835-key",
      placements: [],
      spaces: [
        { id: "small", path: ["building", "small"], surfaces: [] },
        { id: "hall", path: ["building", "hall"], surfaces: [] },
      ],
    };
    const facesBySpace: ReadonlyMap<string, readonly IAutoMovieEnvironmentRoomFace[]> = new Map([
      ["small", smallEnvFaces],
      ["hall", hallEnvFaces],
    ]);

    for (const eventCount of [8, 16]) {
      let preparedRegions: number = 0;
      let faceReads: number = 0;
      const acoustics = preparePlaceAcoustics(
        compiledEnv,
        (spaceId: string): readonly IAutoMovieEnvironmentRoomFace[] | null => {
          ++faceReads;
          return facesBySpace.get(spaceId) ?? null;
        },
        (): void => {
          ++preparedRegions;
        },
      );
      assert.ok(acoustics !== null);
      assert.equal(acoustics.roomCount, 2);
      assert.equal(faceReads, 2);
      assert.equal(preparedRegions, 2);

      for (let i: number = 0; i < eventCount; ++i) {
        const resSmall = acoustics.resolve(pt(2, 2, 2), pt(3, 2, 2), 1);
        const resHall = acoustics.resolve(pt(24, 2, 4), pt(26, 2, 4), 2);
        const resDiff = acoustics.resolve(pt(2, 2, 2), pt(26, 2, 4), 24);
        const resOut = acoustics.resolve(pt(60, 2, 60), pt(62, 2, 60), 2);
        assert.ok(resSmall.success && resSmall.value.path === "same-room");
        assert.ok(resHall.success && resHall.value.path === "same-room");
        assert.ok(resDiff.success && resDiff.value.path === "different-room");
        assert.ok(resOut.success && resOut.value.path === "outdoor");
        assert.ok(nclose(resSmall.value.room!.volumeCubicMeters, 125, 1e-6));
        assert.ok(nclose(resSmall.value.room!.surfaceSquareMeters, 150, 1e-6));
        assert.ok(nclose(resHall.value.room!.volumeCubicMeters, 720, 1e-6));
        assert.ok(nclose(resHall.value.room!.surfaceSquareMeters, 504, 1e-6));
        assert.ok(
          resHall.value.reverberationTimeSeconds! >
            resSmall.value.reverberationTimeSeconds!,
        );
      }
      // Exact work-count proof: 0 additional room preparations or face reads across N and 2N events!
      assert.equal(faceReads, 2);
      assert.equal(preparedRegions, 2);

      // End-to-end mix proof through public AutoMovieFilmSound.renderProductionSound!
      const smallResp = acoustics.resolve(pt(2, 2, 2), pt(3, 2, 2), 1);
      const hallResp = acoustics.resolve(pt(24, 2, 4), pt(26, 2, 4), 2);
      const outResp = acoustics.resolve(pt(60, 2, 60), pt(62, 2, 60), 2);
      const renderWithResp = (resp: ReturnType<typeof acoustics.resolve>): Float32Array<ArrayBufferLike> => {
        const res = AutoMovieFilmSound.renderProductionSound({
          plan: {
            ...empty,
            totalFrames: 48,
            events: [{ ...makeEventAt("e", pt(2, 2, 2), pt(3, 2, 2)), acousticResponse: resp }],
          },
          assets: new Map([["click.wav", clickWav]]),
        });
        assert.ok(res.success);
        return res.value.pcm;
      };
      const pcmSmall = renderWithResp(smallResp);
      const pcmHall = renderWithResp(hallResp);
      const pcmOut = renderWithResp(outResp);
      assert.ok(energyBetween(pcmSmall, 0.05, 0.2) > 0);
      assert.ok(energyBetween(pcmHall, 0.4, 1.0) > energyBetween(pcmSmall, 0.4, 1.0));
      assert.equal(energyBetween(pcmOut, 0.05, 1.0), 0);
    }
  });
});
