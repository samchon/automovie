import { SPEED_OF_SOUND } from "../interior-acoustics/SPEED_OF_SOUND";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieEnvironmentRoomFace, IAutoMovieProductionSoundEvent, IAutoMovieProductionSoundPlan, IAutoMovieSoundAbsorption,
  IAutoMovieSoundRoom, IAutoMovieSoundRoomFace, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSoundRoom } from "../../sound/AutoMovieFilmSoundRoom";
import { renderProductionSound } from "../sound-rendering/renderProductionSound";
import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import { ECHO_OMISSION_PEAK_BOUND } from "./ECHO_OMISSION_PEAK_BOUND";
import type { IRoomEchoes } from "./IRoomEchoes";
import { mixEventEchoes } from "./mixEventEchoes";
import { prepareRoomEchoes } from "./prepareRoomEchoes";

const RATE: number = 48_000;

function p(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
function takes(share: number): IAutoMovieSoundAbsorption {
  return { bands: [{ hz: 1000, absorption: share }] };
}
/** The upright wall over a line on the floor, 3 m high, with the room at the left of the way from `a` to `b` seen from above. */
function wall(id: string, a: [number, number], b: [number, number], absorption: IAutoMovieSoundAbsorption | null): IAutoMovieSoundRoomFace {
  return { id, absorption, outline: [p(a[0], 0, a[1]), p(a[0], 3, a[1]), p(b[0], 3, b[1]), p(b[0], 0, b[1])] };
}
/**
 * A room of 6 m by 4 m by 3 m, whose walls keep a fifth of the energy, its floor
 * all but nothing, and whose ceiling is open.
 */
const box: IAutoMovieSoundRoomFace[] = [
  wall("west", [0, 0], [0, 4], takes(0.2)),
  wall("south", [0, 4], [6, 4], takes(0.2)),
  wall("east", [6, 4], [6, 0], takes(0.2)),
  wall("north", [6, 0], [0, 0], takes(0.2)),
  { id: "floor", absorption: takes(0), outline: [p(0, 0, 0), p(0, 0, 4), p(6, 0, 4), p(6, 0, 0)] },
  { id: "ceiling", absorption: takes(1), outline: [p(0, 3, 0), p(6, 3, 0), p(6, 3, 4), p(0, 3, 4)] },
];
const room: IAutoMovieSoundRoom = {
  id: "study", size: { volumeCubicMeters: 72, surfaceSquareMeters: 108 }, reverberationTimeSeconds: 0.4, faces: box,
};
const source: IAutoMovieVector3 = p(1, 1, 2);
const listener: IAutoMovieVector3 = p(4, 1, 2);

function images(patch: Partial<IAutoMovieSoundRoom>, from: IAutoMovieVector3 = source, to: IAutoMovieVector3 = listener): string[] {
  const echoes: IRoomEchoes | null = prepareRoomEchoes({ ...room, ...patch })(from, to);
  return (echoes?.paths ?? []).map(({ image: { x, y, z } }): string =>
    [x, y, z].map((value): number => Math.round(value * 1e6) / 1e6 + 0).join()).sort();
}

describe("the first echoes in a room", (): void => {
  test("come from the mirror image in each face that gives something back", (): void => {
    assert.deepEqual(images({}), ["-1,1,2", "1,-1,2", "1,1,-2", "1,1,6", "11,1,2"].sort());
    assert.deepEqual(images({ reflections: 0 }), []);
    assert.deepEqual(images({ faces: undefined }), []);
  });

  test("meet one face more with each order", (): void => {
    // Off the middle, so that no way meets two faces at their edge.
    const from: IAutoMovieVector3 = p(1, 1, 1.5);
    const first: string[] = images({}, from);
    const second: string[] = images({ reflections: 2 }, from).filter((image): boolean => !first.includes(image));
    // Each pair of opposite walls gives two, and each corner of two faces one.
    assert.deepEqual(second, [
      "13,1,1.5", "-11,1,1.5", "1,1,9.5", "1,1,-6.5",
      "-1,1,-1.5", "-1,1,6.5", "11,1,-1.5", "11,1,6.5",
      "-1,-1,1.5", "11,-1,1.5", "1,-1,-1.5", "1,-1,6.5",
    ].sort());
  });

  test("pass no wall: a listener outside hears none, nor one round the corner of a wall", (): void => {
    assert.deepEqual(images({}, source, p(9, 1, 2)), []);
    // An L of two arms that are 2 m wide. The corner at (2, 2) hides most of one arm from the other.
    const faces: IAutoMovieSoundRoomFace[] = [
      wall("a", [0, 0], [0, 6], takes(0.2)), wall("b", [0, 6], [2, 6], takes(0.2)), wall("c", [2, 6], [2, 2], takes(0.2)),
      wall("d", [2, 2], [6, 2], takes(0.2)), wall("e", [6, 2], [6, 0], takes(0.2)), wall("f", [6, 0], [0, 0], takes(0.2)),
    ];
    // From deep in one arm to deep in the other, `c` or `d` cuts every way of one echo.
    assert.deepEqual(images({ faces }, p(1, 1, 5), p(5, 1, 1)), []);
    assert.deepEqual(images({ faces }, p(1, 1, 3), p(3, 1, 1)), ["-1,1,3", "1,1,-3"].sort());
  });

  test("leave a source on the floor its own sound there, also where a foot sinks in", (): void => {
    for (const height of [0, 0.004, -0.004])
      assert.equal(images({}, p(1, height, 2)).length, 4);
    assert.equal(images({}, p(1, 0.05, 2)).length, 5);
  });

  test("take the share of the place where they meet the face, and the average one where nobody knows it", (): void => {
    // The floor is met at (2.5, 0, 2).
    const rug: IAutoMovieSoundRoomFace.IPatch = {
      outline: [p(2, 0, 1), p(2, 0, 3), p(3, 0, 3), p(3, 0, 1)], absorption: takes(0.75),
    };
    function floor(patch: Partial<IAutoMovieSoundRoomFace>): number | undefined {
      const faces: IAutoMovieSoundRoomFace[] = box.map((face) => face.id === "floor" ? { ...face, ...patch } : face);
      return prepareRoomEchoes({ ...room, faces })(source, listener)!.paths.find(({ image }): boolean => image.y < 0)?.losses[0]!.decibels(1000);
    }
    assert.ok(nclose(floor({})!, 0, 1e-12));
    assert.ok(nclose(floor({ patches: [rug] })!, 10 * Math.log10(0.25), 1e-9));
    assert.equal(floor({ patches: [{ ...rug, absorption: takes(1) }] }), undefined);
    // A mean free time of 4 · 72 / (108 · 343) s, of a fall by 60 dB in 0.4 s.
    assert.ok(nclose(floor({ absorption: null })!, (-60 * (4 * 72) / (108 * SPEED_OF_SOUND)) / 0.4, 1e-9));
  });
});

/** A film of one second with one click of the amplitude 1 at 1 m. */
function mix(patch: Partial<IAutoMovieSoundRoom>, turned?: IAutoMovieProductionSoundEvent["listenerRotation"]): ReturnType<typeof renderProductionSound> {
  const recording: Float32Array = new Float32Array(8);
  recording[0] = 1;
  const plan: IAutoMovieProductionSoundPlan = {
    version: 1, inputFingerprint: "plan", fps: 24, totalFrames: 24, sampleRate: RATE, channels: 2, cues: [], dialogue: [],
    rooms: [{ ...room, ...patch }],
    events: [{
      id: "click", shot: "shot", event: "click", kind: "contact", frame: 0, timeSeconds: 0,
      emitter: source, listener, distanceMeters: 3, memberCount: 1, spreadRadiusMeters: 0, densityGain: 1,
      pan: 0, direction: p(0, 0, -1), attenuation: 1 / 3, seed: 1,
      ...(turned && { listenerRotation: turned }),
      sound: { source: { type: "recording", asset: "click.wav" } },
    }],
  };
  return renderProductionSound({ plan, assets: new Map([["click.wav", recording]]) });
}
function pcm(...props: Parameters<typeof mix>): Float32Array<ArrayBufferLike> {
  const result: ReturnType<typeof mix> = mix(...props);
  assert.ok(result.success);
  return result.value.pcm;
}

describe("a mix in a room with faces", (): void => {
  // The mean free time is 373 samples. The echo of the floor arrives after
  // (√13 − 3) m, which is 85 samples, before every later one.
  const floor: number = Math.round(((Math.sqrt(13) - 3) / SPEED_OF_SOUND) * RATE);

  test("holds each echo after the way it takes, at the level of that way", (): void => {
    const heard: Float32Array<ArrayBufferLike> = pcm({});
    assert.ok(nclose(heard[0]!, Math.SQRT1_2 / 3, 1e-6));
    assert.ok(heard.subarray(2, floor * 2).every((value): boolean => value === 0));
    // The floor keeps nothing, so its echo is the click at the end of √13 m.
    assert.ok(nclose(heard[floor * 2]!, Math.SQRT1_2 / Math.sqrt(13), 1e-5));
    assert.equal(heard[floor * 2], heard[floor * 2 + 1]);
  });

  test("lets an echo come from its side", (): void => {
    // Turned by a quarter to the left, the camera looks along −x. The west wall
    // lies before it, the image in the north wall to its right.
    const turned = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const faces: IAutoMovieSoundRoomFace[] = box.filter(({ id }): boolean => id === "north");
    const heard: Float32Array<ArrayBufferLike> = pcm({ faces, gainDb: -200 }, turned);
    const first: number = Math.round((2 / SPEED_OF_SOUND) * RATE);
    // The image stands 3 m before the camera and 4 m to its right, 5 m away. The wall leaves four fifths.
    const level: number = Math.sqrt(0.8) / 5;
    assert.ok(nclose(heard[first * 2]!, level * Math.sqrt(0.1), 1e-5));
    assert.ok(nclose(heard[first * 2 + 1]!, level * Math.sqrt(0.9), 1e-5));
  });

  test("starts the reverberation after its echoes, with what they leave", (): void => {
    function energy(samples: Float32Array<ArrayBufferLike>): number {
      return samples.reduce((sum, value): number => sum + value * value, 0);
    }
    const whole: Float32Array<ArrayBufferLike> = pcm({ faces: undefined });
    assert.deepEqual(pcm({ reflections: 0 }), whole);
    const free: number = Math.round(((4 * 72) / (108 * SPEED_OF_SOUND)) * RATE);
    const silent: Float32Array<ArrayBufferLike> = pcm({ gainDb: -400 });
    const echoed: Float32Array = pcm({}).map((value, index): number => value - silent[index]!);
    assert.ok(echoed.subarray(0, free * 2).every((value): boolean => Math.abs(value) < 1e-7));
    const left: number = energy(echoed) / energy(whole.subarray(2));
    assert.ok(nclose(left, Math.exp((-6 * Math.LN10 * 4 * 72) / (108 * SPEED_OF_SOUND * 0.4)), 1e-3));
  });

  test("names a face without a plane, a share above one and a broken order", (): void => {
    function paths(patch: Partial<IAutoMovieSoundRoom>): string[] {
      const result: ReturnType<typeof mix> = mix(patch);
      return result.success ? [] : result.errors.map(({ path }): string => path!);
    }
    const bent: IAutoMovieSoundRoomFace = { ...box[0]!, outline: [p(0, 0, 0), p(1, 3, 0), p(0, 3, 4), p(0, 0, 4)] };
    assert.deepEqual(paths({ faces: [bent] }), ["$input.plan.rooms[0].faces"]);
    assert.deepEqual(paths({ faces: [{ ...box[0]!, outline: [p(0, 0, 0), p(0, 1, 0), p(0, 2, 0)] }] }), ["$input.plan.rooms[0].faces"]);
    assert.deepEqual(paths({ faces: [{ ...box[0]!, absorption: takes(1.2) }] }), ["$input.plan.rooms[0].faces"]);
    assert.deepEqual(paths({ reflections: 1.5 }), ["$input.plan.rooms[0].reflections"]);
  });
});

test("the faces of a building's room take their openings by what fills them", (): void => {
  const face: IAutoMovieEnvironmentRoomFace = {
    id: "wall", kind: "wall", outline: box[0]!.outline, holes: [], normal: p(1, 0, 0), material: "brick", behind: null,
    openings: [
      { id: "door", outline: [p(0, 0, 1), p(0, 2, 1), p(0, 2, 2), p(0, 0, 2)], to: null, placement: "door",
        fill: [{ material: "wood", area: 1 }] },
      { id: "passage", outline: [p(0, 0, 3), p(0, 2, 3), p(0, 2, 4), p(0, 0, 4)], to: "hall", placement: null, fill: [] },
      { id: "gate", outline: [p(0, 0, 0), p(0, 2, 0), p(0, 2, 1), p(0, 0, 1)], to: null, placement: "gate",
        fill: [{ material: "wood", area: 1 }, { material: "moss", area: 1 }] },
    ],
  };
  const surfaces: Record<string, IAutoMovieSoundAbsorption> = {
    brick: takes(0.03), wood: { bands: [{ hz: 500, absorption: 0.1 }, { hz: 2000, absorption: 0.3 }] },
  };
  const [taken] = AutoMovieFilmSoundRoom.faces([face], (material) => surfaces[material as string] ?? null);
  assert.deepEqual(taken!.absorption, takes(0.03));
  const [door, passage, gate] = taken!.patches!;
  // Half of the door stands open.
  assert.deepEqual(door!.absorption!.bands.map(({ hz }): number => hz), [500, 2000]);
  assert.ok(nclose(door!.absorption!.bands[0]!.absorption, 0.55, 1e-12));
  assert.ok(nclose(door!.absorption!.bands[1]!.absorption, 0.65, 1e-12));
  assert.ok(passage!.absorption!.bands.every(({ absorption }): boolean => absorption === 1));
  assert.equal(gate!.absorption, null);
});

test("omits echo paths only while their summed certified peak stays below half a 16-bit step", (): void => {
  const signal = new Float64Array(64);
  signal[0] = 1;
  const event: IAutoMovieProductionSoundEvent = {
    id: "loud", shot: "shot", event: "loud", kind: "contact", frame: 0, timeSeconds: 0,
    emitter: p(0, 0, 1), listener: p(0, 0, 0), distanceMeters: 1,
    memberCount: 1, spreadRadiusMeters: 0, densityGain: 1,
    pan: 0, direction: p(0, 0, 1), attenuation: 1, seed: 1,
  };
  const loudPath: IRoomEchoes.IPath = {
    image: p(0, 0, 2),
    losses: [{ decibels: (): number => -6 }],
  };
  // 50 quiet paths each at ~2e-7 linear gain (sum ~1e-5 < 1/65536 = 1.5259e-5).
  const quietPaths: IRoomEchoes.IPath[] = Array.from({ length: 50 }, (_, i): IRoomEchoes.IPath => ({
    image: p(0, 0, 2 + (i + 1) * 0.01),
    losses: [{ decibels: (): number => -128 }],
  }));
  const echoes: IRoomEchoes = {
    paths: [loudPath, ...quietPaths],
    order: 2,
    speedOfSoundMetersPerSecond: SPEED_OF_SOUND,
  };
  const law = { kind: "inverse-distance-v1", referenceMeters: 1 } as const;
  let placeCalls: number = 0;
  const countedStage = {
    ...STEREO_STAGE,
    place(direction: IAutoMovieVector3, gains: Float64Array): void {
      ++placeCalls;
      STEREO_STAGE.place(direction, gains);
    },
  };
  const out = new Float32Array(2048 * 2);
  const report = mixEventEchoes(out, RATE, event, echoes, law, (): number => 0, countedStage, signal);
  assert.equal(report.omittedPaths, 50);
  assert.ok(report.omittedPeakBound < ECHO_OMISSION_PEAK_BOUND);
  assert.equal(placeCalls, 1);

  // Kept path alone produces exact bit-for-bit output of the omitted run.
  const keptOnly = new Float32Array(2048 * 2);
  mixEventEchoes(keptOnly, RATE, event, { ...echoes, paths: [loudPath] }, law, (): number => 0, STEREO_STAGE, signal);
  for (let i: number = 0; i < out.length; ++i) assert.ok(Object.is(out[i], keptOnly[i]), `kept[${i}]`);

  // Positive control: adding a louder path that pushes the sum above half a 16-bit step mixes it.
  const audibleExtra: IRoomEchoes.IPath = {
    image: p(0, 0, 2.5),
    losses: [{ decibels: (): number => -80 }],
  };
  let controlCalls: number = 0;
  const controlStage = {
    ...STEREO_STAGE,
    place(direction: IAutoMovieVector3, gains: Float64Array): void {
      ++controlCalls;
      STEREO_STAGE.place(direction, gains);
    },
  };
  const controlOut = new Float32Array(2048 * 2);
  const controlReport = mixEventEchoes(
    controlOut, RATE, event, { ...echoes, paths: [loudPath, ...quietPaths, audibleExtra] },
    law, (): number => 0, controlStage, signal,
  );
  assert.equal(controlCalls, 2);
  assert.equal(controlReport.omittedPaths, 50);
  assert.ok(controlOut.some((v, i): boolean => v !== out[i]));
});
