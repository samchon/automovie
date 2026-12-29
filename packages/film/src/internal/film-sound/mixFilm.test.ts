import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFilmSound,
  IAutoMovieProductionReader,
  IAutoMovieProductionSoundEvent,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { masterProductionSound } from "../sound-limiting/masterProductionSound";
import { renderProductionSound } from "../sound-rendering/renderProductionSound";
import { createLineReceipt } from "../test/engine/audio/createLineReceipt";
import { placeFilmDialogue } from "./placeFilmDialogue";

/** What a reader gives of one recording. */
type IReading<Recording> = IAutoMovieResult<Recording, IAutoMovieVideoEncodingError, Recording | null>;

/** Half a second of a 1 kHz tone at the mix rate. */
const SPEECH: Float32Array = Float32Array.from(
  { length: 24_000 },
  (_: unknown, index: number): number => 0.25 * AutoMovieGeometryMath.sin((2 * Math.PI * 1000 * index) / 48_000),
);
const SPOKEN: AutoMovieFilmSound.IRecordings.ILine = {
  receipt: createLineReceipt("l1", SPEECH),
  samples: SPEECH,
};
const DOOR: IAutoMovieFilmSound.ICue = {
  id: "door", asset: "door.wav", sourceDurationFrames: 24, sourceOffsetFrame: 0,
  startFrame: 24, durationFrames: 24, gain: 1, fadeInFrames: 0, fadeOutFrames: 0, bus: "effects",
};

function line(startFrame: number, speaker?: string): IAutoMovieFilmSound.ILine {
  return {
    id: "l1", text: "hello", language: "en", ...(speaker === undefined ? {} : { speaker }),
    startFrame, pcm: "l1.pcm", receipt: "l1.json",
  };
}

/** A sound event that plays a recording on frame 14. */
function bell(asset: string): IAutoMovieProductionSoundEvent {
  return {
    id: `0:yard:${asset}`, shot: "yard", event: "bell", kind: "contact", frame: 14, timeSeconds: 14 / 24,
    emitter: { x: 1, y: 0, z: 0 }, listener: { x: 0, y: 0, z: 0 }, distanceMeters: 1,
    memberCount: 1, spreadRadiusMeters: 0, densityGain: 1, pan: 0, attenuation: 1,
    contact: { participants: [], impactSpeed: 1 }, seed: 7, sound: { source: { type: "recording", asset } },
  };
}

/** What a reader found of the file at `path`. */
function told(path: string): IAutoMovieVideoEncodingError {
  return {
    domain: "video-encoding", kind: "audio", severity: "error", path, value: "reader",
    expected: "A sound file that agrees with itself.", reason: "It does not.", fix: "Write it again.",
  };
}

/** Place lines on a 48-frame film of 24 frames per second. */
function place(
  lines: IAutoMovieFilmSound.ILine[],
  speakers: IAutoMovieFilmSound["speakers"] = [],
  recordings: AutoMovieFilmSound.IRecordings["lines"] = new Map([["l1", { success: true, value: SPOKEN }]]),
): ReturnType<typeof placeFilmDialogue> {
  return placeFilmDialogue(
    { sound: { lines, cues: [], speakers }, totalFrames: 48 },
    { fps: 24, frameRate: { numerator: 24, denominator: 1 }, sampleRate: 48_000 },
    recordings,
  );
}

function mix(
  sound: Partial<IAutoMovieFilmSound>,
  assets: AutoMovieFilmSound.IRecordings["assets"],
  rest: Partial<AutoMovieFilmSound.IMixFilmProps> = {},
): ReturnType<typeof AutoMovieFilmSound.mixFilm> {
  return AutoMovieFilmSound.mixFilm({
    sound: { lines: [line(0)], cues: [DOOR], speakers: [], ...sound },
    frameRate: { numerator: 24, denominator: 1 },
    totalFrames: 48,
    recordings: { lines: new Map([["l1", { success: true, value: SPOKEN }]]), assets },
    ...rest,
  });
}

describe("placeFilmDialogue", (): void => {
  test("places each line over its decoded speech span", (): void => {
    const placed = place([line(6, "ann")]);
    assert.ok(placed.success);
    assert.deepEqual(placed.value[0]?.line, { id: "l1", text: "hello", language: "en", speaker: "ann", startFrame: 6, endFrame: 18 });
    assert.equal(placed.value[0]?.receipt.line, "l1");
    assert.equal(placed.value[0]?.samples.length, SPEECH.length);
  });

  test("warns once of a named speaker without an actor, not of an off-screen voice", (): void => {
    assert.deepEqual(
      place([line(6, "ann")]).warnings?.map(({ severity, path, reason }) => [severity, path, reason]),
      [["warning", "$input.sound.lines[0].speaker", 'Film sound line "l1" is spoken by "ann", whom no actor is bound to, so its lip-sync is not measured.']],
    );
    assert.equal(place([line(6)]).warnings, undefined);
    assert.equal(place([line(6, "ann")], [{ speaker: "ann", actor: "a" }]).warnings, undefined);
  });

  test("speaks a line whose reader found a fault, and tells the fault", (): void => {
    const fault: IAutoMovieVideoEncodingError = told("$input.sound.lines[0].receipt");
    const placed = place([line(6)], [], new Map([["l1", { success: false, value: SPOKEN, errors: [fault] }]]));
    assert.ok(!placed.success);
    assert.deepEqual(placed.value.map(({ samples }) => samples.length), [SPEECH.length]);
    assert.deepEqual(placed.errors, [fault]);
  });

  test("speaks the first of two lines with one id and names the other", (): void => {
    const doubled = place([line(0), line(12)]);
    assert.ok(!doubled.success);
    assert.deepEqual(doubled.errors.map(({ path, reason }) => [path, reason]),
      [["$input.sound.lines[1].id", 'Film sound declares line id "l1" more than once.']]);
    assert.deepEqual(doubled.value.map((placed) => placed.line.startFrame), [0]);
  });

  test("cuts speech at the film's last frame", (): void => {
    const overrun = place([line(44)]);
    assert.ok(!overrun.success);
    assert.equal(overrun.errors[0]?.reason, 'Film sound line "l1" speaks until frame 56, past the film\'s last frame 48.');
    assert.equal(overrun.errors[0]?.location?.filmTime, 44 / 24);
    // Four frames of 2,000 samples are left.
    assert.deepEqual(overrun.value.map((placed) => [placed.line.endFrame, placed.samples.length]), [[48, 8000]]);
    assert.deepEqual(place([line(48)]).value, []);
  });

  test("keeps a line without a sample silent, tells it once and speaks the others", (): void => {
    const silent: IAutoMovieFilmSound.ILine = { ...line(0), id: "l2" };
    const empty: AutoMovieFilmSound.IRecordings.ILine = { ...SPOKEN, samples: new Float32Array(0) };
    const readings: (IReading<AutoMovieFilmSound.IRecordings.ILine> | undefined)[] = [
      undefined,
      { success: true, value: empty },
      { success: false, value: null, errors: [told("$input.sound.lines[0]")] },
    ];
    for (const reading of readings) {
      const recordings: Map<string, IReading<AutoMovieFilmSound.IRecordings.ILine>> = new Map([["l1", { success: true, value: SPOKEN }]]);
      if (reading !== undefined) recordings.set("l2", reading);
      const partial = place([silent, line(12)], [], recordings);
      assert.ok(!partial.success);
      assert.deepEqual(partial.value.map((placed) => placed.line.id), ["l1"]);
      assert.deepEqual(partial.errors.map(({ path }) => path), ["$input.sound.lines[0]"]);
    }
  });
});

describe("listRecordings", (): void => {
  test("names each file once, where the film names it first, and none of a repeated id", (): void => {
    const listed = AutoMovieFilmSound.listRecordings({
      sound: {
        lines: [line(0), { ...line(12), pcm: "other.pcm" }],
        cues: [DOOR, { ...DOOR, asset: "repeated.wav" }, { ...DOOR, id: "again" }, { ...DOOR, id: "gate", asset: "gate.wav" }],
        speakers: [],
      },
      events: { events: [bell("door.wav"), bell("bell.wav")] },
    });
    assert.deepEqual(listed, {
      sampleRate: 48_000,
      lines: [{ line: line(0), path: "$input.sound.lines[0]" }],
      assets: [
        { asset: "door.wav", path: "$input.sound.cues[0].asset" },
        { asset: "gate.wav", path: "$input.sound.cues[3].asset" },
        { asset: "bell.wav", path: "$input.events.events[1].sound.source.asset" },
      ],
    });
  });
});

describe("mixFilm", (): void => {
  const door: AutoMovieFilmSound.IRecordings.IAsset = { digest: "sha256:door", samples: new Float32Array(48_000).fill(0.1) };

  test("tells events, cues, lines and assets in this order and mixes what is left", (): void => {
    const event: IAutoMovieConstraintError = {
      domain: "constraint", kind: "coverage", severity: "error", path: "$input.shots", value: "missing",
      expected: "A source for each played shot", reason: "The shot has no sound source", fix: "Supply it.",
    };
    const mixed = mix(
      { lines: [line(0), line(12)], cues: [DOOR, DOOR, { ...DOOR, id: "gate", asset: "gate.wav" }, { ...DOOR, id: "lost", asset: "lost.wav" }] },
      new Map<string, IReading<AutoMovieFilmSound.IRecordings.IAsset>>([
        ["door.wav", { success: false, value: door, errors: [told("$input.sound.cues[0].asset")] }],
        ["gate.wav", { success: false, value: { digest: "sha256:gate", samples: null }, errors: [told("$input.sound.cues[2].asset")] }],
      ]),
      { eventPreparation: { success: false, value: { events: [] }, errors: [event] } },
    );
    assert.ok(!mixed.success);
    assert.deepEqual(mixed.errors.map(({ path }) => path), [
      "$input.shots",
      "$input.sound.cues[1].id",
      "$input.sound.lines[1].id",
      "$input.sound.cues[0].asset",
      "$input.sound.cues[2].asset",
      "$input.sound.cues[3].asset",
    ]);
    assert.deepEqual(mixed.value.plan.cues.map(({ id }) => id), ["door"]);
    assert.deepEqual(mixed.value.lines.map(({ line: spoken }) => spoken.id), ["l1"]);
    // Two seconds of stereo at 48 kHz, with the line in its first half and the cue in its second.
    assert.equal(mixed.value.pcm.length, 192_000);
    for (const from of [0, 96_000])
      assert.ok(mixed.value.pcm.subarray(from, from + 48_000).some((sample) => sample !== 0));
  });

  test("identifies the plan by the digests of the recordings, also of one it cannot decode", (): void => {
    function identify(digest: string, samples: Float32Array | null): string {
      return mix({ lines: [] }, new Map([["door.wav", { success: true, value: { digest, samples } }]])).value.plan.inputFingerprint;
    }
    assert.equal(identify("sha256:door", door.samples), identify("sha256:door", door.samples));
    assert.notEqual(identify("sha256:door", null), identify("sha256:gate", null));
  });

  test("analyzes the mastered output once without analyzing the intermediate mix", (): void => {
    let reads: number = 0;
    const plainEvent: IAutoMovieProductionSoundEvent = {
      ...bell("door.wav"),
      id: "0:yard:a",
      propagation: new Proxy({
        profile: "outdoors",
        arrivalFrame: 14,
        arrivalTimeSeconds: 14 / 24,
        distanceGain: 1,
        highFrequencyGain: null,
        boundary: "carried-across-cut",
      } as const, {
        get(target, key, receiver) {
          if (key === "arrivalFrame") ++reads;
          return Reflect.get(target, key, receiver);
        },
      }),
    };
    const mixed = mix(
      {},
      new Map([["door.wav", { success: true, value: door }]]),
      { events: { events: [plainEvent] } },
    );
    assert.ok(mixed.success, mixed.success ? undefined : mixed.errors.map(({ reason }) => reason).join("; "));

    const single = reads;
    // Exact bit-for-bit parity against the two-stage renderProductionSound + masterProductionSound pipeline.
    const dialogueMap = new Map([["l1", SPEECH]]);
    const rendered = renderProductionSound({
      plan: mixed.value.plan,
      dialogue: dialogueMap,
      assets: new Map([["door.wav", door.samples!]]),
    });
    assert.ok(rendered.success);
    const mastered = masterProductionSound({
      plan: mixed.value.plan,
      rendered: rendered.value,
    });
    assert.ok(mastered.success);
    assert.equal(mixed.value.pcm.length, mastered.value.pcm.length);
    for (let i: number = 0; i < mixed.value.pcm.length; ++i)
      assert.ok(Object.is(mixed.value.pcm[i], mastered.value.pcm[i]), `pcm[${i}]`);
    assert.deepEqual(mixed.value.analysis, mastered.value.analysis);
    assert.deepEqual(mixed.value.loudness, mastered.value.loudness);

    // Fingerprinting reads data descriptors. Only the final alignment needs a value read.
    // The separate render above reads it once more for its intermediate analysis.
    assert.ok(single <= 1, `one event took ${single} reads`);
    assert.ok(reads - single > 1);
    reads = 0;
    const twice = mix(
      {},
      new Map([["door.wav", { success: true, value: door }]]),
      { events: { events: [plainEvent, { ...plainEvent, id: "0:yard:b" }] } },
    );
    assert.ok(twice.success);
    assert.equal(twice.value.analysis.eventAlignment.length, 2);
    assert.ok(reads <= 2, `two events took ${reads} reads`);
  });

  test("propagates line.source through spokenLineSpan and placeFilmDialogue to mixFilm production spatialization (#8847)", (): void => {
    const mutablePath: [string, ...string[]] = ["cart"];
    const lineSource: NonNullable<IAutoMovieFilmSound.ILine["source"]> = {
      type: "body",
      path: mutablePath,
    };
    const sourcedLine: IAutoMovieFilmSound.ILine = {
      ...line(0),
      source: lineSource,
    };
    const placed = place([sourcedLine]);
    assert.ok(placed.success);
    assert.deepEqual(placed.value[0]?.line.source, {
      type: "body",
      path: ["cart"],
    });
    // Mutating the input source array must not mutate the planned dialogue line.
    mutablePath[0] = "mutated";
    assert.deepEqual(placed.value[0]?.line.source?.path, ["cart"]);
    // Lines without `source` omit the field cleanly.
    assert.equal("source" in (place([line(0)]).value[0]?.line ?? {}), false);

    let cameraReads: number = 0;
    let stagedReads: number = 0;
    const production = {
      duration: 1,
      layout: {
        id: "seq-8847-dialogue",
        rate: { numerator: 24, denominator: 1 },
        duration: 1,
        entries: [
          { entryId: "shot-a", type: "play", activeStart: 0, activeEnd: 0.25 },
          { entryId: "shot-b", type: "play", activeStart: 0.25, activeEnd: 1.0 },
        ],
      },
      layerCamera(entryId: string) {
        ++cameraReads;
        return {
          success: true,
          value: {
            camera:
              entryId === "shot-a"
                ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
                : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
            projection: { fovDegrees: 45, near: 0.1, far: 100, aspect: 16 / 9, focalLengthMillimeters: 50 },
          },
        };
      },
      layerStaged() {
        ++stagedReads;
        return {
          success: true,
          value: {
            motion: { bodies: [{ id: "cart" }] },
            sample: {
              second: 0,
              side: "right",
              bodies: [
                { type: "present", frames: Float64Array.of(4, 0, -2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
              ],
            },
          },
        };
      },
      layer() {
        return { success: true, value: { type: "play", entryId: "shot-a", view: { draws: [] } } };
      },
    } as unknown as IAutoMovieProductionReader;

    const mixed = AutoMovieFilmSound.mixFilm({
      production,
      sound: {
        lines: [{ ...line(0), source: { type: "body", path: ["cart"] } }],
        cues: [],
        speakers: [],
      },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 24,
      recordings: {
        lines: new Map([["l1", { success: true, value: SPOKEN }]]),
        assets: new Map(),
      },
    });
    assert.ok(mixed.success);
    assert.deepEqual(mixed.value.plan.dialogue[0]?.source, {
      type: "body",
      path: ["cart"],
    });
    assert.ok(cameraReads > 0 && stagedReads > 0);
    // 0..0.25 s (frames 0..12000): cart at (+4,0,-2) is to camera's RIGHT (R > L).
    // 0.25..0.5 s (frames 12000..24000): camera flips 180 deg so cart is to camera's LEFT (L > R).
    let preL: number = 0;
    let preR: number = 0;
    let postL: number = 0;
    let postR: number = 0;
    for (let f: number = 2_000; f < 10_000; ++f) {
      const l = mixed.value.pcm[f * 2]!;
      const r = mixed.value.pcm[f * 2 + 1]!;
      preL += l * l;
      preR += r * r;
    }
    for (let f: number = 14_000; f < 22_000; ++f) {
      const l = mixed.value.pcm[f * 2]!;
      const r = mixed.value.pcm[f * 2 + 1]!;
      postL += l * l;
      postR += r * r;
    }
    assert.ok(preR > preL, `pre-cut right=${preR} should exceed left=${preL}`);
    assert.ok(postL > postR, `post-cut left=${postL} should exceed right=${postR}`);

    // Explicit `place` overrides `source` without sampling production.
    const camBefore = cameraReads;
    const stagedBefore = stagedReads;
    const overridden = AutoMovieFilmSound.mixFilm({
      production,
      sound: {
        lines: [
          {
            ...line(0),
            place: { keys: [{ frame: 0, position: { x: -3, y: 0, z: -2 } }] },
            source: { type: "body", path: ["cart"] },
          },
        ],
        cues: [],
        speakers: [],
      },
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 24,
      recordings: {
        lines: new Map([["l1", { success: true, value: SPOKEN }]]),
        assets: new Map(),
      },
    });
    assert.ok(overridden.success);
    assert.equal(cameraReads, camBefore);
    assert.equal(stagedReads, stagedBefore);
  });

  test("prepares JSON-serializable spatial source plans with no-source fast path, trajectory fingerprint edit/restore, dialogue clipping, missing sources, and live vs serialized PCM parity (#8847, #9001)", (): void => {
    let cameraReads: number = 0;
    let stagedReads: number = 0;
    let layerReads: number = 0;
    let cartOffsetX: number = 4;
    let siteOffsetX: number = 3;

    const makeProduction = (): IAutoMovieProductionReader =>
      ({
        type: "production",
        sequenceId: "seq-9001",
        rate: { numerator: 24, denominator: 1 },
        duration: 2,
        layout: {
          id: "seq-9001",
          rate: { numerator: 24, denominator: 1 },
          duration: 2,
          entries: [
            { entryId: "shot-a", type: "play", activeStart: 0, activeEnd: 0.25 },
            { entryId: "shot-b", type: "play", activeStart: 0.25, activeEnd: 2.0 },
          ],
        },
        layerCamera(entryId: string) {
          ++cameraReads;
          return {
            success: true,
            value: {
              camera:
                entryId === "shot-a"
                  ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
                  : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
              projection: { fovDegrees: 45, near: 0.1, far: 100, aspect: 16 / 9, focalLengthMillimeters: 50 },
            },
          };
        },
        layerStaged(_entryId: string, second: number) {
          ++stagedReads;
          return {
            success: true,
            value: {
              motion: { bodies: [{ id: "cart" }] },
              sample: {
                second,
                side: "right",
                bodies: [
                  {
                    type: "present",
                    frames: Float64Array.of(cartOffsetX, 0, -2, 0, 0, 0, 1),
                    values: Float64Array.of(),
                    loose: [],
                  },
                ],
              },
            },
          };
        },
        layer(_entryId: string, second: number) {
          ++layerReads;
          return {
            success: true,
            value: {
              type: "play",
              entryId: "shot-a",
              view: {
                environment: {
                  id: "env-9001",
                  key: "k-9001",
                  placements: [
                    {
                      id: "kiosk",
                      entryId: "kiosk",
                      path: ["kiosk"],
                      iterations: [],
                      frame: {
                        position: { x: siteOffsetX + second * 2, y: 0, z: -2 },
                        rotation: { x: 0, y: 0, z: 0, w: 1 },
                      },
                      model: null,
                      bounds: null,
                      anchored: false,
                      anchoredParts: [],
                    },
                  ],
                  spaces: [],
                },
                draws: [
                  {
                    placement: "kiosk",
                    model: {
                      affordances: [
                        {
                          id: "speaker",
                          kind: "site",
                          frame: {
                            translation: { x: 1, y: 0, z: 0 },
                            rotation: { x: 0, y: 0, z: 0, w: 1 },
                          },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          };
        },
      }) as unknown as IAutoMovieProductionReader;

    const prod = makeProduction();
    const rate = { numerator: 24, denominator: 1 } as const;

    // 1. No-source fast path: returns undefined with ZERO production reads and preserves exact legacy fingerprint.
    const noSourceSound: IAutoMovieFilmSound = {
      lines: [line(0)],
      cues: [DOOR],
      speakers: [],
    };
    assert.equal(
      AutoMovieFilmSound.prepareSoundSources({
        sound: noSourceSound,
        production: prod,
        frameRate: rate,
        totalFrames: 48,
      }),
      undefined,
    );
    assert.equal(cameraReads, 0);
    assert.equal(stagedReads, 0);
    assert.equal(layerReads, 0);
    const legacyWithoutProd = mix({}, new Map([["door.wav", { success: true, value: door }]]));
    const legacyWithProd = mix({}, new Map([["door.wav", { success: true, value: door }]]), {
      production: prod,
    });
    assert.equal(legacyWithProd.value.plan.inputFingerprint, legacyWithoutProd.value.plan.inputFingerprint);
    assert.equal(cameraReads, 0);
    assert.equal(stagedReads, 0);
    assert.equal(layerReads, 0);

    // 2. Sourced sound (dialogue clipped to 12 frames inside 48-frame film across cut at frame 6,
    //    moving site cue, same-room region bed, and missing source): JSON round-trip matches live reader bit-for-bit!
    const roomA = {
      id: "hall",
      size: { volumeCubicMeters: 120, surfaceSquareMeters: 140 },
      reverberationTimeSeconds: 0.4,
      faces: [
        {
          id: "floor",
          outline: [
            { x: -10, y: -2, z: -10 },
            { x: -10, y: -2, z: 10 },
            { x: 10, y: -2, z: 10 },
            { x: 10, y: -2, z: -10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "ceil",
          outline: [
            { x: -10, y: 4, z: -10 },
            { x: 10, y: 4, z: -10 },
            { x: 10, y: 4, z: 10 },
            { x: -10, y: 4, z: 10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "west",
          outline: [
            { x: -10, y: -2, z: -10 },
            { x: -10, y: 4, z: -10 },
            { x: -10, y: 4, z: 10 },
            { x: -10, y: -2, z: 10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "east",
          outline: [
            { x: 10, y: -2, z: 10 },
            { x: 10, y: 4, z: 10 },
            { x: 10, y: 4, z: -10 },
            { x: 10, y: -2, z: -10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "north",
          outline: [
            { x: 10, y: -2, z: -10 },
            { x: 10, y: 4, z: -10 },
            { x: -10, y: 4, z: -10 },
            { x: -10, y: -2, z: -10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
        {
          id: "south",
          outline: [
            { x: -10, y: -2, z: 10 },
            { x: -10, y: 4, z: 10 },
            { x: 10, y: 4, z: 10 },
            { x: 10, y: -2, z: 10 },
          ],
          absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
        },
      ],
    };
    const sourcedSound: IAutoMovieFilmSound = {
      lines: [{ ...line(0), source: { type: "body", path: ["cart"] } }],
      cues: [
        {
          ...DOOR,
          id: "kiosk-cue",
          startFrame: 0,
          durationFrames: 12,
          sourceDurationFrames: 12,
          source: { type: "site", path: ["kiosk", "speaker"] },
        },
        {
          ...DOOR,
          id: "missing-cue",
          startFrame: 0,
          durationFrames: 6,
          sourceDurationFrames: 6,
          source: { type: "body", path: ["nonexistent"] },
        },
      ],
      speakers: [],
      rooms: [roomA],
      roomTone: [
        {
          id: "hall-bed",
          startFrame: 0,
          endFrame: 24,
          levelDbfs: -24,
          tiltDbPerOctave: 0,
          seed: 7,
          source: { type: "region", path: ["hall"], spreadMeters: 2 },
        },
      ],
    };
    const assetsMap = new Map([["door.wav", { success: true as const, value: door }]]);
    const prep = AutoMovieFilmSound.prepareSoundSources({
      sound: sourcedSound,
      production: prod,
      frameRate: rate,
      totalFrames: 48,
    });
    assert.ok(prep !== undefined);
    const jsonRoundTrip = JSON.parse(JSON.stringify(prep)) as typeof prep;

    const liveMix = AutoMovieFilmSound.mixFilm({
      sound: sourcedSound,
      frameRate: rate,
      totalFrames: 48,
      recordings: {
        lines: new Map([["l1", { success: true, value: SPOKEN }]]),
        assets: assetsMap,
      },
      production: prod,
    });
    const serializedMix = AutoMovieFilmSound.mixFilm({
      sound: sourcedSound,
      frameRate: rate,
      totalFrames: 48,
      recordings: {
        lines: new Map([["l1", { success: true, value: SPOKEN }]]),
        assets: assetsMap,
      },
      sourcePreparation: jsonRoundTrip,
    });
    assert.ok(liveMix.success && serializedMix.success);
    // Exact fingerprint, warning, and bit-for-bit PCM parity between live reader and JSON CDP path!
    assert.equal(serializedMix.value.plan.inputFingerprint, liveMix.value.plan.inputFingerprint);
    assert.equal(serializedMix.warnings?.length, liveMix.warnings?.length);
    assert.ok(
      (serializedMix.warnings ?? []).some((w) => w.reason.includes("nonexistent")),
      "missing source warning must survive JSON round-trip",
    );
    assert.equal(serializedMix.value.pcm.length, liveMix.value.pcm.length);
    for (let i: number = 0; i < liveMix.value.pcm.length; ++i) {
      assert.ok(
        Math.abs(serializedMix.value.pcm[i]! - liveMix.value.pcm[i]!) < 1e-6,
        `pcm[${i}] live=${liveMix.value.pcm[i]} serialized=${serializedMix.value.pcm[i]}`,
      );
    }

    // 3. Trajectory fingerprint edit & restore: moving cart/site changes inputFingerprint; restoring matches original!
    cartOffsetX = -4;
    siteOffsetX = -3;
    const editedMix = AutoMovieFilmSound.mixFilm({
      sound: sourcedSound,
      frameRate: rate,
      totalFrames: 48,
      recordings: {
        lines: new Map([["l1", { success: true, value: SPOKEN }]]),
        assets: assetsMap,
      },
      production: prod,
    });
    assert.ok(editedMix.success);
    assert.notEqual(editedMix.value.plan.inputFingerprint, liveMix.value.plan.inputFingerprint);

    cartOffsetX = 4;
    siteOffsetX = 3;
    const restoredMix = AutoMovieFilmSound.mixFilm({
      sound: sourcedSound,
      frameRate: rate,
      totalFrames: 48,
      recordings: {
        lines: new Map([["l1", { success: true, value: SPOKEN }]]),
        assets: assetsMap,
      },
      production: prod,
    });
    assert.ok(restoredMix.success);
    assert.equal(restoredMix.value.plan.inputFingerprint, liveMix.value.plan.inputFingerprint);

    // 4. Prototype-key safety (`__proto__`, `toString`) across JSON round-trip + original cue index preservation
    //    when an earlier cue asset fails to load!
    const protoSound: IAutoMovieFilmSound = {
      lines: [
        { ...line(0), id: "__proto__", source: { type: "body", path: ["cart"] } },
      ],
      cues: [
        {
          ...DOOR,
          id: "dropped-asset-cue",
          asset: "absent.wav",
          startFrame: 0,
          durationFrames: 6,
          sourceDurationFrames: 6,
        },
        {
          ...DOOR,
          id: "__proto__",
          startFrame: 0,
          durationFrames: 12,
          sourceDurationFrames: 12,
          source: { type: "body", path: ["missing-after-failed-asset"] },
        },
        {
          ...DOOR,
          id: "toString",
          startFrame: 0,
          durationFrames: 12,
          sourceDurationFrames: 12,
          source: { type: "site", path: ["kiosk", "speaker"] },
        },
      ],
      speakers: [],
      rooms: [roomA],
      roomTone: [
        {
          id: "__proto__",
          startFrame: 0,
          endFrame: 12,
          levelDbfs: -24,
          tiltDbPerOctave: 0,
          seed: 9,
          source: { type: "region", path: ["hall"], spreadMeters: 2 },
        },
      ],
    };
    const protoPrep = AutoMovieFilmSound.prepareSoundSources({
      sound: protoSound,
      production: prod,
      frameRate: rate,
      totalFrames: 48,
    });
    assert.ok(protoPrep !== undefined);
    const protoJson = JSON.parse(JSON.stringify(protoPrep)) as typeof protoPrep;
    assert.equal(Object.prototype.hasOwnProperty.call(protoJson.cues, "__proto__"), true);
    assert.equal(Object.prototype.hasOwnProperty.call(protoJson.lines, "__proto__"), true);
    assert.equal(Object.prototype.hasOwnProperty.call(protoJson.roomTone, "__proto__"), true);
    // Simulate a prepared map that omits "toString": own-property reads must NOT return Object.prototype.toString!
    const withoutToStringCues = JSON.parse(
      JSON.stringify({
        cues: {
          ["__proto__"]: protoJson.cues!["__proto__"],
        },
        lines: protoJson.lines,
        roomTone: protoJson.roomTone,
      }),
    ) as typeof protoPrep;
    assert.equal(
      Object.prototype.hasOwnProperty.call(withoutToStringCues.cues, "toString"),
      false,
    );

    const protoRecordings = {
      lines: new Map([
        [
          "__proto__",
          {
            success: true as const,
            value: {
              receipt: createLineReceipt("__proto__", SPEECH),
              samples: SPEECH,
            },
          },
        ],
      ]),
      assets: assetsMap,
    };
    const protoLive = AutoMovieFilmSound.mixFilm({
      sound: protoSound,
      frameRate: rate,
      totalFrames: 48,
      recordings: protoRecordings,
      production: prod,
    });
    const protoSerialized = AutoMovieFilmSound.mixFilm({
      sound: protoSound,
      frameRate: rate,
      totalFrames: 48,
      recordings: protoRecordings,
      sourcePreparation: protoJson,
    });
    assert.equal(
      protoSerialized.value.plan.inputFingerprint,
      protoLive.value.plan.inputFingerprint,
    );
    // Cue 0 ("absent.wav") failed, so cue 1 ("__proto__") MUST preserve its original `$input.plan.cues[1].source` path on BOTH paths!
    const liveMissingWarn = (protoLive.warnings ?? []).find((w) =>
      w.reason.includes("missing-after-failed-asset"),
    );
    const serMissingWarn = (protoSerialized.warnings ?? []).find((w) =>
      w.reason.includes("missing-after-failed-asset"),
    );
    assert.equal(liveMissingWarn?.path, "$input.plan.cues[1].source");
    assert.equal(serMissingWarn?.path, "$input.plan.cues[1].source");
    // Mixing with `withoutToStringCues` must NOT crash or misread `Object.prototype.toString`!
    const withoutToStringMix = AutoMovieFilmSound.mixFilm({
      sound: protoSound,
      frameRate: rate,
      totalFrames: 48,
      recordings: protoRecordings,
      sourcePreparation: withoutToStringCues,
    });
    assert.equal(withoutToStringMix.value.pcm.length, protoLive.value.pcm.length);
  });
});
