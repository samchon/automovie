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
import type { ProductionReader } from "../reader/ProductionReader";
import { productionSound } from "../reader/productionSound";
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

  test("keeps a walled pillar out of outdoor sound paths", (): void => {
    const pt = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
    const shiftFaces = (
      faces: readonly IAutoMovieEnvironmentRoomFace[],
      dx: number,
      dz: number,
    ): IAutoMovieEnvironmentRoomFace[] =>
      faces.map((f) => ({
        ...f,
        outline: f.outline.map((p) => pt(p.x + dx, p.y, p.z + dz)),
        holes: f.holes.map((h) => h.map((p) => pt(p.x + dx, p.y, p.z + dz))),
        openings: f.openings.map((o) => ({
          ...o,
          outline: o.outline.map((p) => pt(p.x + dx, p.y, p.z + dz)),
        })),
      }));

    const buildRoom = (
      id: string,
      x0: number,
      x1: number,
      opts: {
        readonly eastOpenings?: IAutoMovieEnvironmentRoomFace["openings"];
        readonly eastBehind?: string | null;
        readonly westBehind?: string | null;
        readonly pillar?: boolean;
        readonly stairTo?: string;
        readonly material?: "concrete" | "brick";
      } = {},
    ): IAutoMovieEnvironmentRoomFace[] => {
      const mat = opts.material ?? "concrete";
      const px0 = x0 + 1;
      const px1 = x0 + 2;
      const pz0 = 1;
      const pz1 = 2;
      // Floor normal is +Y (outer CCW seen from inside = +Y -> (x0,z0),(x0,z1),(x1,z1),(x1,z0));
      // hole has opposite winding so measureRegionVolume subtracts the 1 m² pillar footprint.
      const floorHoles = opts.pillar
        ? [[pt(px0, 0, pz0), pt(px1, 0, pz0), pt(px1, 0, pz1), pt(px0, 0, pz1)]]
        : [];
      const ceilHoles = opts.pillar
        ? [[pt(px0, 3, pz0), pt(px0, 3, pz1), pt(px1, 3, pz1), pt(px1, 3, pz0)]]
        : [];
      const ceilOpenings: IAutoMovieEnvironmentRoomFace["openings"] =
        opts.stairTo !== undefined
          ? [
              {
                id: `${id}-stair`,
                to: opts.stairTo,
                placement: null,
                outline: [pt(x0 + 0.2, 3, 0.2), pt(x0 + 0.8, 3, 0.2), pt(x0 + 0.8, 3, 0.8), pt(x0 + 0.2, 3, 0.8)],
                fill: [],
              },
            ]
          : [];
      const faces: IAutoMovieEnvironmentRoomFace[] = [
        {
          id: `${id}-floor`,
          kind: "floor",
          outline: [pt(x0, 0, 0), pt(x0, 0, 3), pt(x1, 0, 3), pt(x1, 0, 0)],
          holes: floorHoles,
          openings: [],
          normal: pt(0, 1, 0),
          material: mat,
          behind: null,
        },
        {
          id: `${id}-ceil`,
          kind: "ceiling",
          outline: [pt(x0, 3, 0), pt(x1, 3, 0), pt(x1, 3, 3), pt(x0, 3, 3)],
          holes: ceilHoles,
          openings: ceilOpenings,
          normal: pt(0, -1, 0),
          material: mat,
          behind: null,
        },
        {
          id: `${id}-west`,
          kind: "wall",
          outline: [pt(x0, 0, 0), pt(x0, 3, 0), pt(x0, 3, 3), pt(x0, 0, 3)],
          holes: [],
          openings: [],
          normal: pt(1, 0, 0),
          material: mat,
          behind: opts.westBehind ?? null,
        },
        {
          id: `${id}-east`,
          kind: "wall",
          outline: [pt(x1, 0, 3), pt(x1, 3, 3), pt(x1, 3, 0), pt(x1, 0, 0)],
          holes: [],
          openings: opts.eastOpenings ?? [],
          normal: pt(-1, 0, 0),
          material: mat,
          behind: opts.eastBehind ?? null,
        },
        {
          id: `${id}-north`,
          kind: "wall",
          outline: [pt(x1, 0, 0), pt(x1, 3, 0), pt(x0, 3, 0), pt(x0, 0, 0)],
          holes: [],
          openings: [],
          normal: pt(0, 0, 1),
          material: mat,
          behind: null,
        },
        {
          id: `${id}-south`,
          kind: "wall",
          outline: [pt(x0, 0, 3), pt(x0, 3, 3), pt(x1, 3, 3), pt(x1, 0, 3)],
          holes: [],
          openings: [],
          normal: pt(0, 0, -1),
          material: mat,
          behind: null,
        },
      ];
      if (opts.pillar) {
        // Four solid return walls of the 1 m square pillar (normals face into room B).
        faces.push(
          {
            id: `${id}-pillar-w`,
            kind: "wall",
            outline: [pt(px0, 0, pz1), pt(px0, 3, pz1), pt(px0, 3, pz0), pt(px0, 0, pz0)],
            holes: [],
            openings: [],
            normal: pt(-1, 0, 0),
            material: null,
            behind: null,
          },
          {
            id: `${id}-pillar-e`,
            kind: "wall",
            outline: [pt(px1, 0, pz0), pt(px1, 3, pz0), pt(px1, 3, pz1), pt(px1, 0, pz1)],
            holes: [],
            openings: [],
            normal: pt(1, 0, 0),
            material: null,
            behind: null,
          },
          {
            id: `${id}-pillar-n`,
            kind: "wall",
            outline: [pt(px0, 0, pz0), pt(px0, 3, pz0), pt(px1, 3, pz0), pt(px1, 0, pz0)],
            holes: [],
            openings: [],
            normal: pt(0, 0, -1),
            material: null,
            behind: null,
          },
          {
            id: `${id}-pillar-s`,
            kind: "wall",
            outline: [pt(px1, 0, pz1), pt(px1, 3, pz1), pt(px0, 3, pz1), pt(px0, 0, pz1)],
            holes: [],
            openings: [],
            normal: pt(0, 0, 1),
            material: null,
            behind: null,
          },
        );
      }
      return faces;
    };

    const doorAB: IAutoMovieEnvironmentRoomFace["openings"] = [
      { id: "door-ab", to: "B", placement: null, outline: [pt(3, 0, 1), pt(3, 2, 1), pt(3, 2, 2), pt(3, 0, 2)], fill: [] },
    ];
    const envAB: IAutoMovieCompiledEnvironment = {
      id: "ab-pillar",
      key: "k-ab-pillar",
      placements: [],
      spaces: [
        { id: "A", path: ["A"], surfaces: [] },
        { id: "B", path: ["B"], surfaces: [] },
      ],
    };

    // 1. Sealed rooms A & B joined by open 1x2m door: adding a 1m square solid pillar
    //    (with floor/ceiling holes + 4 return walls) in B MUST NOT leak sound to outdoors at unity!
    const noPillar = preparePlaceAcoustics(envAB, (id) =>
      id === "A" ? buildRoom("A", 0, 3, { eastOpenings: doorAB, eastBehind: "B" }) : buildRoom("B", 3, 6, { westBehind: "A" }),
    )!;
    const withPillar = preparePlaceAcoustics(envAB, (id) =>
      id === "A"
        ? buildRoom("A", 0, 3, { eastOpenings: doorAB, eastBehind: "B" })
        : buildRoom("B", 3, 6, { westBehind: "A", pillar: true }),
    )!;

    const srcA = pt(1.5, 1.5, 1.5);
    const outside = pt(12, 1.5, 1.5);
    const rNoPillar = noPillar.resolve(srcA, outside, 10.5);
    const rWithPillar = withPillar.resolve(srcA, outside, 10.5);
    const rReversed = withPillar.resolve(outside, srcA, 10.5);
    assert.ok(rNoPillar.success && rWithPillar.success && rReversed.success);
    // Concrete exterior wall loss (~52 dB @ 1 kHz -> gain ~0.0025), identical with and without pillar and reversed!
    assert.deepEqual(rWithPillar.value.transmissionBands, rNoPillar.value.transmissionBands);
    assert.deepEqual(rReversed.value.transmissionBands, rWithPillar.value.transmissionBands);
    assert.ok(rWithPillar.value.transmissionBands![1]!.gain < 0.01);

    // Net surface area in B with pillar: outer 54 m² - 2 m² holes + 12 m² return walls = 64 m² (no open-hole absorption boost!).
    const rSameB = withPillar.resolve(pt(3.5, 1.5, 0.5), pt(5.5, 1.5, 0.5), 2);
    const rSameNoPillarB = noPillar.resolve(pt(3.5, 1.5, 0.5), pt(5.5, 1.5, 0.5), 2);
    assert.ok(rSameB.success && rSameNoPillarB.success);
    assert.ok(nclose(rSameB.value.room!.surfaceSquareMeters, 64, 1e-6));
    assert.ok(nclose(rSameB.value.room!.volumeCubicMeters, 24, 1e-6));

    // Translation invariance & undo (restoring original pillarless room matches original bands/revision).
    const translated = preparePlaceAcoustics(envAB, (id) =>
      shiftFaces(
        id === "A"
          ? buildRoom("A", 0, 3, { eastOpenings: doorAB, eastBehind: "B" })
          : buildRoom("B", 3, 6, { westBehind: "A", pillar: true }),
        50,
        -20,
      ),
    )!;
    const rTranslated = translated.resolve(pt(51.5, 1.5, -18.5), pt(62, 1.5, -18.5), 10.5);
    assert.ok(rTranslated.success);
    assert.deepEqual(rTranslated.value.transmissionBands, rWithPillar.value.transmissionBands);

    // 2. Real exterior opening in B still transmits at unity (1.0) in every band!
    const withExteriorOpening = preparePlaceAcoustics(envAB, (id) =>
      id === "A"
        ? buildRoom("A", 0, 3, { eastOpenings: doorAB, eastBehind: "B" })
        : buildRoom("B", 3, 6, {
            westBehind: "A",
            pillar: true,
            eastOpenings: [{ id: "ext-door", to: null, placement: null, outline: [pt(6, 0, 1), pt(6, 2, 1), pt(6, 2, 2), pt(6, 0, 2)], fill: [] }],
          }),
    )!;
    const rExtOpen = withExteriorOpening.resolve(srcA, outside, 10.5);
    assert.ok(rExtOpen.success);
    assert.deepEqual(rExtOpen.value.transmissionBands?.map((b) => b.gain), [1, 1, 1]);

    // 3. Ceiling stair opening in B to an upper room C still transmits at unity!
    const envABC: IAutoMovieCompiledEnvironment = {
      id: "abc-stair",
      key: "k-abc-stair",
      placements: [],
      spaces: [
        { id: "A", path: ["A"], surfaces: [] },
        { id: "B", path: ["B"], surfaces: [] },
        { id: "C", path: ["C"], surfaces: [] },
      ],
    };
    const withStair = preparePlaceAcoustics(envABC, (id) => {
      if (id === "A") return buildRoom("A", 0, 3, { eastOpenings: doorAB, eastBehind: "B" });
      if (id === "B") return buildRoom("B", 3, 6, { westBehind: "A", pillar: true, stairTo: "C" });
      return buildRoom("C", 3, 6).map((f) => ({
        ...f,
        outline: f.outline.map((p) => pt(p.x, p.y + 3, p.z)),
      }));
    })!;
    const rStair = withStair.resolve(srcA, pt(4.5, 4.5, 1.5), 4.5);
    assert.ok(rStair.success);
    assert.deepEqual(rStair.value.transmissionBands?.map((b) => b.gain), [1, 1, 1]);
    // Outside from A still stays sealed (concrete wall loss, NOT unity!).
    const rStairOutside = withStair.resolve(srcA, outside, 10.5);
    assert.ok(rStairOutside.success && rStairOutside.value.transmissionBands![1]!.gain < 0.01);
  });

  test("keeps outdoor events independent of prior room loads", (): void => {
    const pt = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
    const hallFaces: IAutoMovieEnvironmentRoomFace[] = [
      { id: "floor", kind: "floor", outline: [pt(0, 0, 0), pt(0, 0, 4), pt(6, 0, 4), pt(6, 0, 0)], holes: [], openings: [], normal: pt(0, 1, 0), material: "concrete", behind: null },
      { id: "ceil", kind: "ceiling", outline: [pt(0, 2.8, 0), pt(6, 2.8, 0), pt(6, 2.8, 4), pt(0, 2.8, 4)], holes: [], openings: [], normal: pt(0, -1, 0), material: "concrete", behind: null },
      { id: "west", kind: "wall", outline: [pt(0, 0, 0), pt(0, 2.8, 0), pt(0, 2.8, 4), pt(0, 0, 4)], holes: [], openings: [], normal: pt(1, 0, 0), material: "concrete", behind: null },
      { id: "east", kind: "wall", outline: [pt(6, 0, 4), pt(6, 2.8, 4), pt(6, 2.8, 0), pt(6, 0, 0)], holes: [], openings: [], normal: pt(-1, 0, 0), material: "concrete", behind: null },
      { id: "north", kind: "wall", outline: [pt(6, 0, 0), pt(6, 2.8, 0), pt(0, 2.8, 0), pt(0, 0, 0)], holes: [], openings: [], normal: pt(0, 0, 1), material: "concrete", behind: null },
      { id: "south", kind: "wall", outline: [pt(0, 0, 4), pt(0, 2.8, 4), pt(6, 2.8, 4), pt(6, 0, 4)], holes: [], openings: [], normal: pt(0, 0, -1), material: "concrete", behind: null },
    ];
    const makeStage = (roomCount: number, withFaces: boolean): { readonly stage: IAutoMovieCompiledEnvironment; readonly reads: () => number; readonly readFaces: (stage: unknown, spaceId: string) => unknown } => {
      let faceReads: number = 0;
      const spaces = Array.from({ length: roomCount }, (_, i) => ({
        id: `hall-${i}`,
        path: [`hall-${i}`] as readonly [string, ...string[]],
        surfaces: [] as readonly string[],
      }));
      const placements = Array.from({ length: roomCount }, (_, i) => ({
        id: `box-${i}`,
        entryId: `box-${i}`,
        path: [`hall-${i}`, `box-${i}`] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: pt(i * 10, 0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: { min: pt(i * 10, 0, 0), max: pt(i * 10 + 6, 2.8, 4) },
        anchored: true,
        anchoredParts: [],
      }));
      const stage: IAutoMovieCompiledEnvironment = {
        id: withFaces ? "bounded-halls" : "roomless-yard",
        key: `k-${roomCount}-${withFaces}`,
        spaces,
        placements,
      };
      return {
        stage,
        reads: () => faceReads,
        readFaces: (_s: unknown, spaceId: string) => {
          ++faceReads;
          if (!withFaces) return { success: true, value: [] };
          const idx = Number(spaceId.slice(5));
          return {
            success: true,
            value: hallFaces.map((f) => ({
              ...f,
              outline: f.outline.map((p) => pt(p.x + idx * 10, p.y, p.z)),
            })),
          };
        },
      };
    };

    const runScenario = (opts: {
      readonly events: readonly { readonly id: string; readonly frame: number; readonly second: number; readonly subject: string; readonly roomOverride?: string }[];
      readonly roomCount?: number;
      readonly withFaces?: boolean;
      readonly hasRoomFacesMethod?: boolean;
    }) => {
      const built = makeStage(opts.roomCount ?? 1, opts.withFaces ?? true);
      const reader = {
        sequenceId: "seq-9067",
        bound: {
          sequence: { id: "seq-9067", name: "9067", rate: { numerator: 24, denominator: 1 }, entries: [] },
          edit: {
            count: 72,
            display: { rate: { numerator: 24, denominator: 1 } },
            spans: [
              {
                index: 0,
                start: { n: 0n, d: 1n },
                end: { n: 72n, d: 24n },
                activeStart: { n: 0n, d: 1n },
                activeEnd: { n: 72n, d: 24n },
                offset: { n: 0n, d: 1n },
                origin: { n: 0n, d: 1n },
                speed: { n: 1n, d: 1n },
              },
            ],
            boundaries: new Map(),
          },
        },
        events: opts.events.map((e) => ({
          id: e.id,
          entryId: "e0",
          shotId: "sh0",
          frame: e.frame,
          filmSecond: e.second,
          staged: null,
        })),
        plays: new Map([
          [
            "e0",
            {
              stage: built.stage,
              binding: {
                range: { start: { n: 0n, d: 1n }, end: { n: 72n, d: 24n } },
                shot: {
                  id: "sh0",
                  events: opts.events.map((e) => ({
                    id: e.id,
                    kind: "arrival",
                    subjects: [e.subject],
                    sound: {
                      source: { type: "recording", asset: "click.wav" },
                      ...(e.roomOverride === undefined ? {} : { room: e.roomOverride }),
                    },
                  })),
                },
              },
              contacts: new Map(),
              camera: (second: number) => ({
                success: true,
                value: {
                  camera: {
                    position: second < 1.0 && opts.events.some((e) => e.subject === "indoor" && e.second === second)
                      ? pt(4, 1.5, 2)
                      : pt(24, 1.5, 2),
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                  projection: { left: -1, right: 1, bottom: -1, top: 1, near: 0.1, far: 100 },
                },
              }),
              staged: {
                motion: {
                  interval: { start: 0, end: 3 },
                  events: [],
                  bodies: [
                    { id: "indoor", rig: { rig: { links: [{ id: "root", parent: null }], sites: [], solids: [], materials: [] } } },
                    { id: "exterior", rig: { rig: { links: [{ id: "root", parent: null }], sites: [], solids: [], materials: [] } } },
                  ],
                  relations: [],
                },
                names: {
                  bodies: new Map([
                    ["indoor", 0],
                    ["exterior", 1],
                  ]),
                  links: new Map(),
                  sites: new Map(),
                },
                placed: new Map(),
                follow: (second: number) => ({ filmSecond: second, place: () => null }),
                playerFor: () => ({
                  read: ({ second }: { second: number }) => ({
                    second,
                    side: "right",
                    bodies: [
                      { type: "present", frames: Float64Array.of(2, 1.5, 2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
                      { type: "present", frames: Float64Array.of(22, 1.5, 2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
                    ],
                  }),
                }),
                read: (second: number) => ({
                  second,
                  side: "right",
                  bodies: [
                    { type: "present", frames: Float64Array.of(2, 1.5, 2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
                    { type: "present", frames: Float64Array.of(22, 1.5, 2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
                  ],
                }),
              },
            },
          ],
        ]),
        stages: opts.hasRoomFacesMethod === false ? {} : { roomFaces: built.readFaces },
        entryIndex: () => 0,
      } as unknown as ProductionReader;
      const soundRes = productionSound(reader);
      assert.ok(soundRes.success);
      return { events: soundRes.value!.events, reads: built.reads() };
    };

    const clickWav = new Float32Array(8);
    clickWav[0] = 1;
    const fallbackRoom: IAutoMovieSoundRoom = {
      id: "shot-fallback",
      size: { volumeCubicMeters: 90, surfaceSquareMeters: 120 },
      reverberationTimeSeconds: 0.4,
      shots: ["sh0"],
    };
    const renderExterior = (ev: IAutoMovieProductionSoundEvent): Float32Array<ArrayBufferLike> => {
      const rendered = AutoMovieFilmSound.renderProductionSound({
        plan: { ...empty, totalFrames: 48, rooms: [fallbackRoom], events: [ev] },
        assets: new Map([["click.wav", clickWav]]),
      });
      assert.ok(rendered.success);
      return rendered.value.pcm;
    };

    // 1. Exterior alone vs exterior after earlier indoor event vs reversed order: IDENTICAL response & isolated PCM!
    const alone = runScenario({
      events: [{ id: "ext", frame: 24, second: 1.0, subject: "exterior" }],
    });
    const withPriorIndoor = runScenario({
      events: [
        { id: "in", frame: 0, second: 0, subject: "indoor" },
        { id: "ext", frame: 24, second: 1.0, subject: "exterior" },
      ],
    });
    const reversedOrder = runScenario({
      events: [
        { id: "ext", frame: 24, second: 1.0, subject: "exterior" },
        { id: "in", frame: 0, second: 0, subject: "indoor" },
      ],
    });
    const extAlone = alone.events.find((e) => e.event === "ext")!;
    const extAfterIn = withPriorIndoor.events.find((e) => e.event === "ext")!;
    const extReversed = reversedOrder.events.find((e) => e.event === "ext")!;
    assert.deepEqual(extAlone.acousticResponse, extAfterIn.acousticResponse);
    assert.deepEqual(extReversed.acousticResponse, extAfterIn.acousticResponse);
    assert.ok(extAlone.acousticResponse?.success && extAlone.acousticResponse.value.path === "outdoor");
    const exactPcmEqual = (
      a: Float32Array<ArrayBufferLike>,
      b: Float32Array<ArrayBufferLike>,
    ): boolean => {
      if (a.length !== b.length) return false;
      for (let i: number = 0; i < a.length; ++i) {
        if (!Object.is(a[i], b[i])) return false;
      }
      return true;
    };
    const pcmAfterIn = renderExterior(extAfterIn);
    assert.ok(exactPcmEqual(renderExterior(extAlone), pcmAfterIn));
    assert.ok(exactPcmEqual(renderExterior(extReversed), pcmAfterIn));

    // 2. Lazy reads preserved: exterior event on 8-room vs 16-room bounded stage probes at most 1 room!
    const lazy8 = runScenario({
      roomCount: 8,
      events: [{ id: "ext", frame: 24, second: 1.0, subject: "exterior" }],
    });
    const lazy16 = runScenario({
      roomCount: 16,
      events: [{ id: "ext", frame: 24, second: 1.0, subject: "exterior" }],
    });
    assert.equal(lazy8.reads, 1);
    assert.equal(lazy16.reads, 1);

    // 3. Old reader without roomFaces, explicit room override, and roomless stage all preserve fallback room!
    const oldReader = runScenario({
      hasRoomFacesMethod: false,
      events: [{ id: "ext", frame: 24, second: 1.0, subject: "exterior" }],
    });
    assert.equal(oldReader.events[0]!.acousticResponse, undefined);
    const oldPcm = renderExterior(oldReader.events[0]!);
    assert.ok(oldPcm.subarray(Math.round(1.1 * RATE) * 2).some((v) => v !== 0));

    const explicitOverride = runScenario({
      events: [
        { id: "in", frame: 0, second: 0, subject: "indoor" },
        { id: "ext", frame: 24, second: 1.0, subject: "exterior", roomOverride: "shot-fallback" },
      ],
    });
    const extOverride = explicitOverride.events.find((e) => e.event === "ext")!;
    assert.equal(extOverride.acousticResponse, undefined);
    assert.ok(renderExterior(extOverride).subarray(Math.round(1.1 * RATE) * 2).some((v) => v !== 0));

    const roomless = runScenario({
      withFaces: false,
      events: [{ id: "ext", frame: 24, second: 1.0, subject: "exterior" }],
    });
    assert.equal(roomless.events[0]!.acousticResponse, undefined);
    assert.ok(renderExterior(roomless.events[0]!).subarray(Math.round(1.1 * RATE) * 2).some((v) => v !== 0));
  });

  test("filters rooms before containment", (): void => {
    const pt = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
    const cubeFaces = (prefix: string): IAutoMovieSoundRoomFace[] => [
      { id: `${prefix}-floor`, outline: [pt(0, 0, 0), pt(0, 0, 4), pt(4, 0, 4), pt(4, 0, 0)], absorption: { bands: [{ hz: 1000, absorption: 0.2 }] } },
      { id: `${prefix}-ceil`, outline: [pt(0, 3, 0), pt(4, 3, 0), pt(4, 3, 4), pt(0, 3, 4)], absorption: { bands: [{ hz: 1000, absorption: 0.2 }] } },
      { id: `${prefix}-west`, outline: [pt(0, 0, 0), pt(0, 3, 0), pt(0, 3, 4), pt(0, 0, 4)], absorption: { bands: [{ hz: 1000, absorption: 0.2 }] } },
      { id: `${prefix}-east`, outline: [pt(4, 0, 4), pt(4, 3, 4), pt(4, 3, 0), pt(4, 0, 0)], absorption: { bands: [{ hz: 1000, absorption: 0.2 }] } },
      { id: `${prefix}-north`, outline: [pt(4, 0, 0), pt(4, 3, 0), pt(0, 3, 0), pt(0, 0, 0)], absorption: { bands: [{ hz: 1000, absorption: 0.2 }] } },
      { id: `${prefix}-south`, outline: [pt(0, 0, 4), pt(0, 3, 4), pt(4, 3, 4), pt(4, 0, 4)], absorption: { bands: [{ hz: 1000, absorption: 0.2 }] } },
    ];
    const roomA: IAutoMovieSoundRoom = {
      id: "box-a",
      size: { volumeCubicMeters: 48, surfaceSquareMeters: 80 },
      reverberationTimeSeconds: 0.2,
      startFrame: 0,
      endFrame: 24,
      faces: cubeFaces("a"),
      reflections: 0,
    };
    const roomB: IAutoMovieSoundRoom = {
      id: "box-b",
      size: { volumeCubicMeters: 48, surfaceSquareMeters: 80 },
      reverberationTimeSeconds: 1.1,
      startFrame: 24,
      endFrame: 48,
      faces: cubeFaces("b"),
      reflections: 0,
    };
    const clickWav = new Float32Array(8);
    clickWav[0] = 1;
    const makeEv = (
      id: string,
      frame: number,
      shot: string = "sh0",
      roomOverride?: string,
    ): IAutoMovieProductionSoundEvent => ({
      id,
      shot,
      event: id,
      kind: "contact",
      frame,
      timeSeconds: frame / 24,
      emitter: pt(1.5, 1.5, 2),
      listener: pt(2.5, 1.5, 2),
      distanceMeters: 1,
      memberCount: 1,
      spreadRadiusMeters: 0,
      densityGain: 1,
      pan: 0,
      direction: pt(0, 0, -1),
      attenuation: 1,
      seed: 11,
      sound: {
        source: { type: "recording", asset: "click.wav" },
        ...(roomOverride === undefined ? {} : { room: roomOverride }),
      },
    });
    const render = (
      roomsList: readonly IAutoMovieSoundRoom[],
      eventsList: readonly IAutoMovieProductionSoundEvent[],
    ): Float32Array<ArrayBufferLike> => {
      const res = renderProductionSound({
        plan: { ...empty, totalFrames: 48, rooms: [...roomsList], events: [...eventsList] },
        assets: new Map([["click.wav", clickWav]]),
      });
      assert.ok(res.success);
      return res.value.pcm;
    };
    const exactPcmEqual = (
      a: Float32Array<ArrayBufferLike>,
      b: Float32Array<ArrayBufferLike>,
    ): boolean => {
      if (a.length !== b.length) return false;
      for (let i: number = 0; i < a.length; ++i) {
        if (!Object.is(a[i], b[i])) return false;
      }
      return true;
    };

    // 1. Overlapping identical boxes A [0,24) and B [24,48): at frame 23 matches A alone; at frame 24 matches B alone!
    //    Reversing declaration order [B, A] produces the exact same PCM!
    const ev23 = makeEv("e23", 23);
    const ev24 = makeEv("e24", 24);
    const refA23 = render([roomA], [ev23]);
    const refB24 = render([roomB], [ev24]);
    assert.ok(exactPcmEqual(render([roomA, roomB], [ev23]), refA23));
    assert.ok(exactPcmEqual(render([roomA, roomB], [ev24]), refB24));
    assert.ok(exactPcmEqual(render([roomB, roomA], [ev23]), refA23));
    assert.ok(exactPcmEqual(render([roomB, roomA], [ev24]), refB24));

    // 2. Shot-only filter, empty shot list `shots: []`, both eligible (preserves declaration order), and explicit override!
    const errors: Parameters<typeof prepareSoundRooms>[2] = [];
    const prepared = prepareSoundRooms(
      {
        ...empty,
        totalFrames: 72,
        rooms: [
          { ...roomA, id: "empty-shots", startFrame: 0, endFrame: 72, shots: [] },
          { ...roomA, id: "shot-1", startFrame: 0, endFrame: 72, shots: ["s1"] },
          { ...roomB, id: "shot-2", startFrame: 0, endFrame: 72, shots: ["s2"] },
        ],
      },
      [0, 1],
      errors,
    );
    assert.deepEqual(errors, []);
    assert.equal(prepared.locate(makeEv("x1", 10, "s1")), "shot-1");
    assert.equal(prepared.locate(makeEv("x2", 10, "s2")), "shot-2");
    assert.equal(prepared.locate(makeEv("x3", 10, "s3")), null);
    assert.equal(prepared.locate(makeEv("x4", 10, "s1", "shot-2")), "shot-2");

    const bothEligible = prepareSoundRooms(
      {
        ...empty,
        totalFrames: 72,
        rooms: [
          { ...roomA, id: "first", startFrame: 0, endFrame: 72 },
          { ...roomB, id: "second", startFrame: 0, endFrame: 72 },
        ],
      },
      [0, 1],
      errors,
    );
    assert.equal(bothEligible.locate(makeEv("b", 10)), "first");

    // 3. Surviving tail from A at frame 23 rings past frame 24 alongside B at frame 24; cut edit & undo restores exact PCM!
    const combined = render([roomA, roomB], [ev23, ev24]);
    assert.equal(exactPcmEqual(combined, refB24), false);
    const edited = render([{ ...roomA, endFrame: 20 }, { ...roomB, startFrame: 20 }], [ev23]);
    assert.ok(exactPcmEqual(edited, render([{ ...roomB, startFrame: 20 }], [ev23])));
    const undone = render([roomA, roomB], [ev23]);
    assert.ok(exactPcmEqual(undone, refA23));
  });
});
