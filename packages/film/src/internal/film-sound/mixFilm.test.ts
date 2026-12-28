import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFilmSound,
  IAutoMovieProductionSoundEvent,
  IAutoMovieResult,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { masterMixedSound } from "../sound-limiting/masterMixedSound";
import { masterProductionSound } from "../sound-limiting/masterProductionSound";
import { mixProductionSound } from "../sound-rendering/mixProductionSound";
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
    const plainEvent: IAutoMovieProductionSoundEvent = {
      ...bell("door.wav"),
      id: "0:yard:a",
      propagation: {
        profile: "outdoors",
        arrivalFrame: 14,
        arrivalTimeSeconds: 14 / 24,
        distanceGain: 1,
        highFrequencyGain: null,
        boundary: "carried-across-cut",
      },
    };
    const mixed = mix(
      {},
      new Map([["door.wav", { success: true, value: door }]]),
      { events: { events: [plainEvent] } },
    );
    assert.ok(mixed.success, mixed.success ? undefined : mixed.errors.map(({ reason }) => reason).join("; "));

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

    // Count arrivalFrame reads across the mixFilm path (mixProductionSound + masterMixedSound) vs two-stage.
    function countedEvent(id: string, onRead: () => void): IAutoMovieProductionSoundEvent {
      return {
        ...bell("door.wav"),
        id,
        propagation: {
          profile: "outdoors",
          get arrivalFrame(): number {
            onRead();
            return 14;
          },
          arrivalTimeSeconds: 14 / 24,
          distanceGain: 1,
          highFrequencyGain: null,
          boundary: "carried-across-cut",
        },
      };
    }
    let singlePassReads: number = 0;
    const singlePlan = {
      ...mixed.value.plan,
      events: [countedEvent("0:yard:a", (): void => { ++singlePassReads; })],
    };
    const unanalyzed = mixProductionSound({
      plan: singlePlan,
      dialogue: dialogueMap,
      assets: new Map([["door.wav", door.samples!]]),
    });
    assert.ok(unanalyzed.success);
    const singleMaster = masterMixedSound(singlePlan, unanalyzed.value.pcm, unanalyzed.value.loudness);
    assert.ok(singleMaster.success);

    let twoPassReads: number = 0;
    const twoPlan = {
      ...mixed.value.plan,
      events: [countedEvent("0:yard:a", (): void => { ++twoPassReads; })],
    };
    const twoRender = renderProductionSound({
      plan: twoPlan,
      dialogue: dialogueMap,
      assets: new Map([["door.wav", door.samples!]]),
    });
    assert.ok(twoRender.success);
    assert.ok(masterProductionSound({ plan: twoPlan, rendered: twoRender.value }).success);
    assert.equal(singlePassReads, twoPassReads - 1);

    // Positive control: adding a second event raises the count and alignment report.
    let twoEventReads: number = 0;
    const twoEventsPlan = {
      ...mixed.value.plan,
      events: [
        countedEvent("0:yard:a", (): void => { ++twoEventReads; }),
        countedEvent("0:yard:b", (): void => { ++twoEventReads; }),
      ],
    };
    const twoMix = mixProductionSound({
      plan: twoEventsPlan,
      dialogue: dialogueMap,
      assets: new Map([["door.wav", door.samples!]]),
    });
    assert.ok(twoMix.success);
    const twoMaster = masterMixedSound(twoEventsPlan, twoMix.value.pcm, twoMix.value.loudness);
    assert.ok(twoMaster.success);
    assert.equal(twoEventReads, 2 * singlePassReads);
    assert.equal(twoMaster.value.analysis.eventAlignment.length, 2);
  });
});
