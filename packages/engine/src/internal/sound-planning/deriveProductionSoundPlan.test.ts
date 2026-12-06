import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieFilmTimeline,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { namedFacts } from "../../../../../tooling/test-runner/src/support/archetypes/namedFacts";
import { productionSoundCompiled } from "../../../../../tooling/test-runner/src/support/engine/productionSoundCompiled";
import { productionSoundContract } from "../../../../../tooling/test-runner/src/support/engine/productionSoundContract";
import { productionSoundTimeline } from "../../../../../tooling/test-runner/src/support/engine/productionSoundTimeline";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deriveProductionSoundPlan } from "./deriveProductionSoundPlan";
import { renderProductionSound } from "../sound-rendering/renderProductionSound";
import type { IAutoMovieDeriveProductionSoundPlan, IAutoMovieFilmTimelineSegment, IAutoMovieProductionSoundCue } from "@automovie/interface";
import { throwsError } from "../../../../../tooling/test-runner/src/support/throwsError";
import type { IAutoMovieProductionViseme, IAutoMovieShotEventContract, IAutoMovieShotPredicate } from "@automovie/interface";
import { productionSoundRefused } from "../../../../../tooling/test-runner/src/support/engine/productionSoundRefused";
import { phonemesToVisemes } from "../dialogue-visemes/phonemesToVisemes";
import type { AutoMovieAcousticMaterial, IAutoMovieModel } from "@automovie/interface";
import { productionSoundDigest } from "../../../../../tooling/test-runner/src/support/engine/productionSoundDigest";
import { shotContractFixture } from "../../../../../tooling/test-runner/src/support/engine/shotContractFixture";
import { contactFoleyFixture } from "../../../../../tooling/test-runner/src/support/engine/contactFoleyFixture";
import { createSoundPropagationTestInputs } from "../../../../../tooling/test-runner/src/support/engine/audio/createSoundPropagationTestInputs";
import type { IAutoMovieAcousticResponseProfile } from "@automovie/interface";
import { test12ValuesClose } from "../../../../../tooling/test-runner/src/support/engine/test12ValuesClose";

const SAMPLE_RATE: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;

function model(
  id: string,
  box: { width: number; height: number; depth: number },
  acoustic: AutoMovieAcousticMaterial | undefined,
): IAutoMovieModel {
  return {
    id: `${id}-model`,
    name: null,
    origin: "generated",
    parts: [
      {
        id: "body",
        name: null,
        geometry: { type: "primitive", shape: { type: "box", ...box } },
        material: "surface",
        attachedBone: null,
        transform: null,
      },
    ],
    skeleton: null,
    body: null,
    materials: [],
    asset: null,
    ...(acoustic === undefined ? {} : { acoustic }),
  };
}

function participant(
  material: AutoMovieAcousticMaterial,
  sizeMeters: number,
): IAutoMovieProductionSoundEvent.IContactParticipant {
  return { subject: material, material, sizeMeters };
}

function render(
  participants:
    | IAutoMovieProductionSoundEvent.IContactParticipant[]
    | undefined,
  impactSpeed: number,
): Float32Array {
  return renderProductionSound({
    plan: {
      version: 1,
      inputFingerprint: productionSoundDigest,
      fps: 10,
      totalFrames: 30,
      sampleRate: SAMPLE_RATE,
      channels: 2,
      events: [
        {
          id: "0:shot:hit",
          shot: "shot",
          event: "hit",
          kind: "contact",
          frame: 0,
          timeSeconds: 0,
          emitter: { x: 0, y: 0, z: -1 },
          listener: { x: 0, y: 0, z: 0 },
          distanceMeters: 1,
          memberCount: 1,
          spreadRadiusMeters: 0,
          densityGain: 1,
          pan: 0,
          attenuation: 1,
          ...(participants === undefined
            ? {}
            : { contact: { participants, impactSpeed } }),
          seed: 1,
        },
      ],
      cues: [],
      dialogue: [],
    },
  }).pcm;
}

function left(pcm: Float32Array): Float32Array {
  return pcm.filter(
    (_value: number, index: number): boolean => index % 2 === 0,
  );
}

function glassFundamental(sizeMeters: number): number {
  return (
    (4.730041 * 4.730041 * Math.sqrt(70e9 / 2500) * 0.05) /
    (2 * Math.PI * Math.sqrt(12) * sizeMeters)
  );
}

function magnitude(samples: Float32Array, hz: number): number {
  let real: number = 0;
  let imaginary: number = 0;
  for (let index: number = 0; index < SAMPLE_RATE * 0.05; ++index) {
    const phase: number = (2 * Math.PI * hz * index) / SAMPLE_RATE;
    real += samples[index]! * Math.cos(phase);
    imaginary -= samples[index]! * Math.sin(phase);
  }
  return Math.hypot(real, imaginary);
}

function tailEnergy(samples: Float32Array): number {
  let total: number = 0;
  for (
    let index: number = SAMPLE_RATE * 0.25;
    index < SAMPLE_RATE * 0.5;
    ++index
  )
    total += samples[index]! * samples[index]!;
  return total;
}

describe("deriveProductionSoundPlan", (): void => {
  test("semantic events deterministically become spatial PCM and review evidence", (): void => {
    const source: IAutoMovieCompiledShotSource = productionSoundCompiled();
    const plan: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan({
        timeline: productionSoundTimeline(),
        contracts: new Map([["sound-shot", productionSoundContract()]]),
        compiled: new Map([["sound-shot", source]]),
      });
    assert.ok(plan.events.length === 6 &&
        plan.events.every(
          (event: IAutoMovieProductionSoundEvent): boolean =>
            event.frame === Math.round(event.timeSeconds * plan.fps),
        ) &&
        plan.events.every(
          (event: IAutoMovieProductionSoundEvent): boolean =>
            event.attenuation > 0,
        ) &&
        plan.events.every(
          (event: IAutoMovieProductionSoundEvent): boolean =>
            event.attenuation <= 1,
        ), "trimmed events are omitted while every audible event stays frame-bound");
    assert.ok(plan.events.some(
        (event: IAutoMovieProductionSoundEvent): boolean => event.pan > 0,
      ) &&
        plan.events.some(
          (event: IAutoMovieProductionSoundEvent): boolean => event.pan < 0,
        ) &&
        plan.events.some((event: IAutoMovieProductionSoundEvent): boolean =>
          nclose(event.pan, 0, 0),
        ), "camera-relative emitters cover nodes, formations and instance sets");
    const formationEvents: IAutoMovieProductionSoundEvent[] = plan.events.filter(
      (event: IAutoMovieProductionSoundEvent): boolean =>
        event.event === "arrival" || event.event === "reveal",
    );
    assert.ok(formationEvents[0] !== undefined &&
        nclose(formationEvents[0].emitter.x, -1.75, 0) &&
        formationEvents[1] !== undefined &&
        nclose(formationEvents[1].emitter.x, 2, 0), "formation emitters sample compact motion at each event time");
    // A 0.3 s line inside the caption's 0.4 s window, loud enough to level: a
    // 220 Hz tone at 0.1 peak.
    const dialogue: Map<string, Float32Array<ArrayBuffer>> = new Map([
      [
        "line",
        Float32Array.from(
          { length: 14_400 },
          (_: unknown, index: number): number =>
            0.1 * Math.sin((2 * Math.PI * 220 * index) / 48_000),
        ),
      ],
    ]);
    const first: IAutoMovieRenderedProductionSound =
      renderProductionSound({
        plan,
        dialogue,
      });
    // The largest offset whose eight-frame trim still fits the ten-frame source:
    // an offset that left the declared source would be refused, not rephased.
    const offsetTimeline: IAutoMovieFilmTimeline = productionSoundTimeline();
    offsetTimeline.tracks.audio[0]!.sourceOffsetFrame = 2;
    const offsetPlan: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan({
        timeline: offsetTimeline,
        contracts: new Map([["sound-shot", productionSoundContract()]]),
        compiled: new Map([["sound-shot", source]]),
      });
    assert.deepEqual(namedFacts([
        [
          "planCuesSourceOffsetFrame",
          (): boolean => plan.cues[0]!.sourceOffsetFrame === 0,
        ],
        [
          "planCuesSourceDurationFrames",
          (): boolean => plan.cues[0]!.sourceDurationFrames === 10,
        ],
        [
          "offsetPlanCuesSourceOffsetFrame",
          (): boolean => offsetPlan.cues[0]!.sourceOffsetFrame === 2,
        ],
      ]), {
        planCuesSourceOffsetFrame: true,
        planCuesSourceDurationFrames: true,
        offsetPlanCuesSourceOffsetFrame: true,
      }, "authored cue source offsets survive planning");
    assert.ok(first.analysis.sampleFrames === 144_000 &&
        first.analysis.integratedLoudness !== null &&
        first.analysis.samplePeak > 0 &&
        first.analysis.samplePeak <= 0.95 &&
        first.analysis.clippingSamples === 0 &&
        first.analysis.eventAlignment.length === plan.events.length &&
        first.analysis.eventAlignment.every(
          (event: {
            id: string;
            expectedSeconds: number;
            peakSeconds: number;
            errorFrames: number;
            passed: boolean;
          }): boolean => event.passed,
        ), "mixed sound is exact-runtime, audible, unclipped and event aligned");
    assert.ok(nclose(first.analysis.runtimeSeconds, 3, 0), "the mixed runtime is exactly three seconds");
  });

  test("adopted source cues follow picture events through trims and repeated shots", (): void => {
    const timeline: IAutoMovieFilmTimeline = productionSoundTimeline();
    const shot: IAutoMovieFilmTimelineSegment = timeline.segments[0]!;
    timeline.segments = [
      { ...shot, sourceOutFrame: 4, endFrame: 4 },
      {
        ...shot,
        sourceInFrame: 4,
        sourceOutFrame: 14,
        startFrame: 4,
        endFrame: 14,
      },
      {
        ...shot,
        sourceInFrame: 2,
        sourceOutFrame: 48,
        startFrame: 14,
        endFrame: 60,
      },
    ];
    const compiled: IAutoMovieCompiledShotSource = productionSoundCompiled();
    const input: IAutoMovieDeriveProductionSoundPlan.IProps = {
      timeline,
      eventCueAssets: new Set(["public/contact.wav"]),
      contracts: new Map([[shot.shot, productionSoundContract()]]),
      compiled: new Map([[shot.shot, compiled]]),
    };
    const cue: IAutoMovieDeriveProductionSoundPlan.IEventCue = {
      id: "recorded-contact",
      asset: "public/contact.wav",
      shot: shot.shot,
      event: "contact",
      offsetFrames: -2,
      durationFrames: 4,
      sourceOffsetFrame: 3,
      sourceDurationFrames: 8,
      gain: 0.5,
      fadeInFrames: 1,
      fadeOutFrames: 3,
      bus: "effects",
    };
    const fixed: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan(input);
    const synced: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan({
        ...input,
        eventCues: [
          cue,
          { ...cue, id: "trimmed-foley", event: "trimmed", offsetFrames: 0 },
        ],
      });
    const placements: IAutoMovieProductionSoundCue[] = synced.cues.slice(
      timeline.tracks.audio.length,
    );
    assert.deepEqual(placements.map(
        (placement: IAutoMovieProductionSoundCue): number => placement.startFrame,
      ), [2, 14], "a contact cue follows both retained starts and honors signed lead");
    assert.ok(new Set(
        placements.map(
          (placement: IAutoMovieProductionSoundCue): string => placement.id,
        ),
      ).size === 2 &&
        placements.every(
          (placement: IAutoMovieProductionSoundCue): boolean =>
            placement.asset === cue.asset &&
            placement.sourceOffsetFrame === 3 &&
            placement.sourceDurationFrames === 8 &&
            placement.durationFrames === 4 &&
            placement.gain === 0.5 &&
            placement.fadeInFrames === 1 &&
            placement.fadeOutFrames === 3 &&
            placement.bus === "effects",
        ), "repeated placements own unique ids and retain the same source trim");
    assert.deepEqual(synced.cues.slice(0, timeline.tracks.audio.length), fixed.cues, "fixed cues preserve order and complete payload");
    assert.deepEqual(synced.events
        .filter(
          (event: IAutoMovieProductionSoundEvent): boolean =>
            event.event === "contact",
        )
        .map((event: IAutoMovieProductionSoundEvent): number => event.frame), [4, 16], "the picture contact belongs to the two retained occurrences");
    assert.deepEqual(synced.events, fixed.events, "semantic events keep their own placement");

    const targets: readonly [shotId: string, eventId: string, time: number][] = [
      ["cut", "part:hit", 0.2],
      ["cut:part", "hit", 0.35],
    ];
    const contract = productionSoundContract();
    const layered: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan({
        ...input,
        timeline: {
          ...timeline,
          segments: targets.map(([shotId], index) => ({
            ...shot,
            shot: shotId,
            sourceOutFrame: 30,
            startFrame: 30 * index,
            endFrame: 30 * (index + 1),
          })),
        },
        contracts: new Map(
          targets.map(([shotId, eventId]) => [
            shotId,
            {
              ...contract,
              id: shotId,
              events: [{ ...contract.events[0]!, id: eventId }],
            },
          ]),
        ),
        compiled: new Map(
          targets.map(([shotId, eventId, time]) => [
            shotId,
            {
              ...compiled,
              shot: { ...compiled.shot, id: shotId },
              eventSamples: [{ id: eventId, time }],
            },
          ]),
        ),
        eventCues: [
          { ...cue, id: 'recorded"hit', shot: "cut:part", event: "hit" },
          { ...cue, shot: "cut", event: "part:hit" },
          { ...cue, id: "layer", shot: "cut", event: "part:hit", offsetFrames: 1 },
        ],
      });
    assert.deepEqual(layered.cues
        .slice(timeline.tracks.audio.length)
        .map(({ id, startFrame }) => ({ id, startFrame })), [
        { id: '["recorded\\"hit","1:cut:part:hit"]', startFrame: 35 },
        { id: '["recorded-contact","0:cut:part:hit"]', startFrame: 2 },
        { id: '["layer","0:cut:part:hit"]', startFrame: 5 },
      ], "punctuated targets stay distinct and layered cues retain mix identities");

    const invalid: ReadonlyArray<
      readonly [
        name: string,
        changes: Partial<IAutoMovieDeriveProductionSoundPlan.IEventCue>,
        diagnostic: string,
      ]
    > = [
      ["undeclared event", { event: "unknown" }, '"unknown"'],
      ["unknown shot", { shot: "unknown-shot" }, '"unknown-shot"'],
      [
        "unadopted asset on a trimmed cue",
        { event: "trimmed", asset: "public/missing.wav" },
        '"public/missing.wav"',
      ],
      ["trim exceeds the asset", { sourceOffsetFrame: 5 }, "whole-frame trim"],
      // Scenarios:
      // 1. Reject non-integer source spans and picture offsets.
      // 2. Reject out-of-range gains and non-integer fades even for trimmed cues.
      ["fractional cue duration", { durationFrames: 4.5 }, "whole-frame trim"],
      [
        "fractional source offset",
        { sourceOffsetFrame: 0.5 },
        "whole-frame trim",
      ],
      [
        "unsafe source duration",
        { sourceDurationFrames: Number.MAX_SAFE_INTEGER + 1 },
        "whole-frame trim",
      ],
      ["fractional picture offset", { offsetFrames: 0.25 }, "frame offset"],
      [
        "placement exceeds the film",
        { offsetFrames: 41 },
        "must fit inside the film",
      ],
      [
        "negative gain on a trimmed cue",
        { event: "trimmed", gain: -1 },
        "gain in [0, 4]",
      ],
      ["gain above the ceiling", { gain: 4.01 }, "gain in [0, 4]"],
      ["negative fade-in", { fadeInFrames: -1 }, "whole-frame fades"],
      ["fractional fade-out", { fadeOutFrames: 0.5 }, "whole-frame fades"],
      [
        "combined fades exceed the span on a trimmed cue",
        { event: "trimmed", fadeInFrames: 2 },
        "sum fits the cue span",
      ],
    ];
    for (const [name, changes, diagnostic] of invalid)
      assert.ok(throwsError(
          (): IAutoMovieProductionSoundPlan =>
            deriveProductionSoundPlan({
              ...input,
              eventCues: [{ ...cue, ...changes }],
            }),
          ['"recorded-contact"', diagnostic],
        ), name);
    assert.ok(throwsError(
        (): IAutoMovieProductionSoundPlan =>
          deriveProductionSoundPlan({
            ...input,
            compiled: new Map([[shot.shot, { ...compiled, eventSamples: [] }]]),
            eventCues: [cue],
          }),
        ['"recorded-contact"', "declared and realized"],
      ), "a declaration without a realized sample refuses");
    assert.ok(throwsError(
        (): IAutoMovieProductionSoundPlan =>
          deriveProductionSoundPlan({
            ...input,
            eventCues: [cue, cue],
          }),
        ['"recorded-contact"', "repeats an authored cue id"],
      ), "duplicate authored cue identity refuses");
  });

  test("caption phonemes become mouth targets, and unsound evidence is refused", (): void => {
    const visemes: IAutoMovieProductionViseme[] =
      phonemesToVisemes({
        chunks: [{ phonemes: "a ɪ u ɛ o h", startSample: 0, endSample: 600 }],
      });
    assert.deepEqual(visemes.map(
        (item: IAutoMovieProductionViseme): [string, number, number] => [
          item.viseme,
          item.startSample,
          item.endSample,
        ],
      ), [
        ["aa", 0, 100],
        ["I", 100, 200],
        ["U", 200, 300],
        ["E", 300, 400],
        ["O", 400, 500],
        ["sil", 500, 600],
      ], "a chunk's phonemes map to MPEG-4 vowels and silence in equal shares");
    assert.deepEqual(phonemesToVisemes({
        chunks: [{ phonemes: " ", startSample: 0, endSample: 20 }],
      }), [], "a chunk of only whitespace adds no phoneme");
    const chunkTimed: IAutoMovieProductionViseme[] =
      phonemesToVisemes({
        chunks: [
          { phonemes: "a", startSample: 0, endSample: 100 },
          { phonemes: "iueo", startSample: 100, endSample: 1_000 },
        ],
      });
    assert.deepEqual(namedFacts([
        ["chunkTimedEndSample", (): boolean => chunkTimed[0]?.endSample === 100],
        [
          "chunkTimedItemIndex",
          (): boolean =>
            chunkTimed.every(
              (item: IAutoMovieProductionViseme, index: number): boolean =>
                index === 0 ||
                item.startSample === chunkTimed[index - 1]!.endSample,
            ),
        ],
        [
          "chunkTimedItemItem",
          (): boolean =>
            chunkTimed
              .map((item: IAutoMovieProductionViseme): string => item.phoneme)
              .join("") === "aiueo",
        ],
      ]), {
        chunkTimedEndSample: true,
        chunkTimedItemIndex: true,
        chunkTimedItemItem: true,
      }, "chunk sample clocks preserve timing and no phoneme token is discarded");
    const source: IAutoMovieCompiledShotSource = productionSoundCompiled();
    const plan: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan({
        timeline: productionSoundTimeline(),
        contracts: new Map([["sound-shot", productionSoundContract()]]),
        compiled: new Map([["sound-shot", source]]),
      });
    const silence: IAutoMovieRenderedProductionSound =
      renderProductionSound({
        plan: { ...plan, events: [], cues: [], dialogue: [] },
      });
    assert.ok(silence.analysis.integratedLoudness === null &&
        nclose(silence.analysis.samplePeak, 0, 0) &&
        nclose(silence.analysis.longestSilenceSeconds, 3, 0), "an empty plan remains exact-runtime measurable silence");
    assert.deepEqual(namedFacts([
        [
          "refusedDeriveProductionSoundPlanTimeline",
          (): boolean =>
            productionSoundRefused(
              (): IAutoMovieProductionSoundPlan =>
                deriveProductionSoundPlan({
                  timeline: productionSoundTimeline(),
                  contracts: new Map(),
                  compiled: new Map(),
                }),
              "current contract and compiled",
            ),
        ],
        [
          "refusedDeriveProductionSoundPlanTimeline2",
          (): boolean =>
            productionSoundRefused(
              (): IAutoMovieProductionSoundPlan =>
                deriveProductionSoundPlan({
                  timeline: productionSoundTimeline(),
                  contracts: new Map([["sound-shot", productionSoundContract()]]),
                  compiled: new Map([
                    [
                      "sound-shot",
                      {
                        ...source,
                        scene: { ...source.scene, cameras: [] },
                      },
                    ],
                  ]),
                }),
              "cannot find",
            ),
        ],
        [
          "refusedDeriveProductionSoundPlanTimeline3",
          (): boolean =>
            productionSoundRefused(
              (): IAutoMovieProductionSoundPlan =>
                deriveProductionSoundPlan({
                  timeline: productionSoundTimeline(),
                  contracts: new Map([
                    ["sound-shot", { ...productionSoundContract(), events: [] }],
                  ]),
                  compiled: new Map([["sound-shot", source]]),
                }),
              "sampled undeclared",
            ),
        ],
        [
          "refusedDeriveProductionSoundPlanTimeline4",
          (): boolean =>
            productionSoundRefused(
              (): IAutoMovieProductionSoundPlan =>
                deriveProductionSoundPlan({
                  timeline: productionSoundTimeline(),
                  contracts: new Map([
                    [
                      "sound-shot",
                      {
                        ...productionSoundContract(),
                        events: productionSoundContract().events.map(
                          (
                            event: IAutoMovieShotEventContract,
                          ): {
                            subjects: string[];
                            id: string;
                            kind:
                              | "contact"
                              | "arrival"
                              | "break"
                              | "reveal"
                              | "transition";
                            window: { from: number; to: number };
                            predicates: IAutoMovieShotPredicate[];
                          } => ({
                            ...event,
                            subjects: ["missing"],
                          }),
                        ),
                      },
                    ],
                  ]),
                  compiled: new Map([["sound-shot", source]]),
                }),
              "no spatially resolved subject",
            ),
        ],
      ]), {
        refusedDeriveProductionSoundPlanTimeline: true,
        refusedDeriveProductionSoundPlanTimeline2: true,
        refusedDeriveProductionSoundPlanTimeline3: true,
        refusedDeriveProductionSoundPlanTimeline4: true,
      }, "sound planning refuses missing and inconsistent compiled evidence");
  });

  test("a contact's foley follows from what touched what, how large each body is and how fast they met", (): void => {
    const { eventOf, landing, node } = contactFoleyFixture;
    const base: IAutoMovieCompiledShotSource = productionSoundCompiled();
    const compiled: IAutoMovieCompiledShotSource = {
      ...base,
      eventSamples: [
        { id: "set-down", time: 0.5 },
        { id: "bump", time: 0.75 },
        { id: "arrive", time: 1 },
      ],
      scene: {
        ...base.scene,
        nodes: [
          node("cup", { x: 0, y: 1, z: -3 }, 1),
          node("table", { x: 0, y: 0, z: -3 }, 1),
          node("crate", { x: 1, y: 0, z: -3 }, 2),
        ],
      },
      models: [
        model("cup", { width: 0.06, height: 0.1, depth: 0.06 }, "glass"),
        model("table", { width: 1.2, height: 0.75, depth: 0.6 }, "wood"),
        model("crate", { width: 0.5, height: 0.4, depth: 0.3 }, undefined),
      ],
      shot: {
        ...base.shot,
        objectMotions: [
          {
            id: "cup-down",
            name: null,
            duration: 1,
            loop: "none",
            tracks: [
              {
                channel: { kind: "node", node: "cup", path: "translation" },
                times: [0, 0.5],
                values: [0, 1, -3, 0, 0, -3],
                interpolation: "linear",
              },
            ],
          },
        ],
      },
    };
    const contracts: IAutoMovieDeriveProductionSoundPlan.IProps["contracts"] =
      new Map([
        [
          "sound-shot",
          shotContractFixture("sound-shot", [
            {
              id: "set-down",
              kind: "contact",
              window: { from: 0.4, to: 0.6 },
              subjects: ["cup", "table"],
              predicates: [],
            },
            {
              id: "bump",
              kind: "contact",
              window: { from: 0.7, to: 0.8 },
              subjects: ["crate"],
              predicates: [],
            },
            {
              id: "arrive",
              kind: "arrival",
              window: { from: 0.9, to: 1.1 },
              subjects: ["table"],
              predicates: [],
            },
          ]),
        ],
      ]);
    const plan: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan({
        timeline: productionSoundTimeline(),
        contracts,
        compiled: new Map([["sound-shot", compiled]]),
      });
    const setDown: IAutoMovieProductionSoundEvent.IContact | undefined = eventOf(
      plan,
      "set-down",
    ).contact;
    assert.ok(setDown !== undefined &&
        setDown.participants.length === 2 &&
        setDown.participants[0]!.subject === "cup" &&
        setDown.participants[0]!.material === "glass" &&
        nclose(setDown.participants[0]!.sizeMeters, 0.1, 1e-9) &&
        setDown.participants[1]!.subject === "table" &&
        setDown.participants[1]!.material === "wood" &&
        nclose(setDown.participants[1]!.sizeMeters, 1.2, 1e-9) &&
        nclose(setDown.impactSpeed, 2, 1e-6), "the struck pair keeps its classes, sizes and approach speed");
    const bump: IAutoMovieProductionSoundEvent.IContact | undefined = eventOf(
      plan,
      "bump",
    ).contact;
    assert.ok(bump !== undefined &&
        bump.participants.length === 1 &&
        bump.participants[0]!.material === "soft" &&
        nclose(bump.participants[0]!.sizeMeters, 1, 1e-9) &&
        bump.impactSpeed === 1 &&
        eventOf(plan, "arrive").contact === undefined, "an unclassed still body is soft at its scaled size and the unit speed");

    const slow: Float32Array = left(
      render([participant("glass", 0.1), participant("wood", 1.2)], 1),
    );
    const fast: Float32Array = left(
      render([participant("glass", 0.1), participant("wood", 1.2)], 2),
    );
    assert.ok(slow.some((value: number): boolean => value !== 0) &&
        slow.every((value: number, index: number): boolean =>
          nclose(fast[index]!, 2 * value, 1e-6),
        ), "amplitude is linear in impact speed");

    const whole: Float32Array = left(render([participant("glass", 0.1)], 1));
    const half: Float32Array = left(render([participant("glass", 0.05)], 1));
    const low: number = glassFundamental(0.1);
    const high: number = glassFundamental(0.05);
    assert.ok(nclose(high, 2 * low, 1e-9) &&
        magnitude(whole, low) > magnitude(whole, high) &&
        magnitude(half, high) > magnitude(half, low), "half the size rings an octave higher");

    const metal: Float32Array = left(render([participant("metal", 0.3)], 1));
    const wood: Float32Array = left(render([participant("wood", 0.3)], 1));
    assert.ok(tailEnergy(metal) > 100 * tailEnergy(wood), "metal rings on after wood of the same size has died away");

    const legacy: Float32Array = left(render(undefined, 1));
    const replay: Float32Array = left(render(undefined, 1));
    const explicit: Float32Array = left(render([participant("soft", 0.3)], 1));
    assert.ok(legacy.some((value: number): boolean => value !== 0) &&
        legacy.every(
          (value: number, index: number): boolean =>
            value === replay[index] && value === explicit[index],
        ), "a contact stored without quantities plays the defined soft default");

    const recorded: IAutoMovieProductionSoundPlan =
      deriveProductionSoundPlan({
        timeline: productionSoundTimeline(),
        contracts,
        compiled: new Map([
          [
            "sound-shot",
            {
              ...compiled,
              shot: {
                ...compiled.shot,
                events: [
                  landing("early", 0.2, { x: 0, y: -9, z: 0 }),
                  landing("landing", 0.5, { x: 0, y: -4, z: 3 }),
                ],
              },
            },
          ],
        ]),
      });
    assert.ok(nclose(eventOf(recorded, "set-down").contact!.impactSpeed, 5, 1e-12), "a recorded landing velocity outranks the baked path");
  });

  // deriveProductionSoundContact.test.ts counts the earlier-pose samples on
  // the sampler itself; this case checks the planned speeds.
  test("a recorded impact reads the earlier pose only when a participant needs it", (): void => {
    const { eventOf, landing, node } = contactFoleyFixture;
    const base: IAutoMovieCompiledShotSource = productionSoundCompiled();
    const compiled: IAutoMovieCompiledShotSource = {
      ...base,
      eventSamples: [{ id: "set-down", time: 0.5 }],
      scene: {
        ...base.scene,
        nodes: [
          node("cup", { x: 0.5, y: 0, z: -3 }, 1),
          node("table", { x: 0, y: 0, z: -3 }, 1),
        ],
      },
      shot: {
        ...base.shot,
        objectMotions: [
          {
            id: "contact-placement",
            name: null,
            duration: 1,
            loop: "none",
            tracks: [
              {
                channel: { kind: "node", node: "cup", path: "translation" },
                times: [0],
                values: [0.5, 0, -3],
                interpolation: "step",
              },
              {
                channel: { kind: "node", node: "table", path: "translation" },
                times: [0, 1],
                values: [0, 0, -3, 1, 0, -3],
                interpolation: "linear",
              },
            ],
          },
        ],
        events: [landing("recorded", 0.5, { x: 5, y: 0, z: 0 })],
      },
    };
    function planContact(subjects: string[]): IAutoMovieProductionSoundEvent.IContact {
      const shot: string = compiled.shot.id;
      const plan: IAutoMovieProductionSoundPlan =
        deriveProductionSoundPlan({
          timeline: productionSoundTimeline(),
          contracts: new Map([
            [
              shot,
              shotContractFixture(shot, [
                {
                  id: "set-down",
                  kind: "contact",
                  window: { from: 0.4, to: 0.6 },
                  subjects,
                  predicates: [],
                },
              ]),
            ],
          ]),
          compiled: new Map([[shot, compiled]]),
        });
      return eventOf(plan, "set-down").contact!;
    }

    const lone: IAutoMovieProductionSoundEvent.IContact = planContact(["cup"]);
    assert.ok(nclose(lone.impactSpeed, 5, 1e-9), "recorded speed against the world");

    const pair: IAutoMovieProductionSoundEvent.IContact = planContact([
      "cup",
      "table",
    ]);
    assert.ok(nclose(pair.impactSpeed, 4, 1e-9), "relative speed against the moving table");
  });

  test("planning preserves derived and providerless adopted acoustic-profile variants", (): void => {
    const {
      digest,
      minimalTimeline,
      minimalContract,
      minimalCompiled,
    }: ReturnType<typeof createSoundPropagationTestInputs> =
      createSoundPropagationTestInputs();

    const derivedPlan: ReturnType<
      typeof deriveProductionSoundPlan
    > = deriveProductionSoundPlan({
      timeline: minimalTimeline(),
      contracts: new Map([["shot", minimalContract()]]),
      compiled: new Map([["shot", minimalCompiled()]]),
      acousticProfile: {
        kind: "derived-room-analysis",
        id: "derived-room",
        solver: "sabine-broadband-v1",
      },
    });

    const providerlessPlan: ReturnType<
      typeof deriveProductionSoundPlan
    > = deriveProductionSoundPlan({
      timeline: minimalTimeline(),
      contracts: new Map([["shot", minimalContract()]]),
      compiled: new Map([["shot", minimalCompiled()]]),
      acousticProfile: {
        kind: "adopted-response",
        id: "providerless",
        asset: "assets/ir.wav",
        digest,
        sampleRate: 48_000,
        roomMappings: [],
      },
    });

    assert.deepEqual({
        derivedProfile: derivedPlan.acousticProfile?.kind,
        providerlessProfile:
          providerlessPlan.acousticProfile?.kind === "adopted-response"
            ? providerlessPlan.acousticProfile.provider
            : "wrong",
      }, {
        derivedProfile: "derived-room-analysis",
        providerlessProfile: undefined,
      }, "derived and providerless acoustic profiles retain their declared variants");
  });

  test("event planning retains equal sort keys and resolves a static formation aggregate without inventing a motion list", (): void => {
    const {
      minimalTimeline,
      minimalContract,
      minimalCompiled,
    }: ReturnType<typeof createSoundPropagationTestInputs> =
      createSoundPropagationTestInputs();

    const duplicatedSampleCompiled: ReturnType<typeof minimalCompiled> =
      minimalCompiled();

    duplicatedSampleCompiled.eventSamples = [
      duplicatedSampleCompiled.eventSamples[0]!,
      { ...duplicatedSampleCompiled.eventSamples[0]! },
    ];

    assert.deepEqual({
        equalSortKeysRetained: deriveProductionSoundPlan({
          timeline: minimalTimeline(),
          contracts: new Map([["shot", minimalContract()]]),
          compiled: new Map([["shot", duplicatedSampleCompiled]]),
        }).events.length,
      }, {
        equalSortKeysRetained: 2,
      }, "equal sort keys retain both authored event samples");

    const crowdCompiled: ReturnType<typeof minimalCompiled> = minimalCompiled();

    crowdCompiled.scene.nodes = [];

    crowdCompiled.formations = [
      {
        id: "crowd",
        centroid: { x: 2, y: 0, z: 0 },
        anchor: { x: 2, y: 0, z: 0 },
        count: 2,
        facingDeg: 0,
        bounds: {
          min: { x: 1, y: 0, z: 0 },
          max: { x: 3, y: 0, z: 0 },
        },
      },
    ] as IAutoMovieCompiledShotSource["formations"];

    delete (crowdCompiled as { formationMotions?: unknown }).formationMotions;

    const crowdContract: ReturnType<typeof minimalContract> = minimalContract();

    crowdContract.events[0]!.subjects = ["crowd"];

    assert.deepEqual(deriveProductionSoundPlan({
        timeline: minimalTimeline(),
        contracts: new Map([["shot", crowdContract]]),
        compiled: new Map([["shot", crowdCompiled]]),
      }).events[0]!.memberCount, 2, "a static formation remains a resolved aggregate when no motion list exists");
  });

  test("planning snapshots selected profiles and samples both emitter and listener at the event's actual story time", (): void => {
    const {
      digest,
      profile,
      minimalTimeline,
      minimalContract,
      minimalCompiled,
    }: ReturnType<typeof createSoundPropagationTestInputs> =
      createSoundPropagationTestInputs();

    const selectedProfile: ReturnType<typeof profile> = profile();

    const acousticProfile: IAutoMovieAcousticResponseProfile = {
      kind: "adopted-response",
      id: "hall-ir",
      asset: "assets/hall.wav",
      digest,
      sampleRate: 48_000,
      roomMappings: [{ source: "hall", listener: "hall", response: "main" }],
      provider: { name: "declared archive", version: "1" },
    };

    const moving: ReturnType<typeof minimalCompiled> = minimalCompiled();

    moving.shot.objectMotions = [
      {
        id: "actor-motion",
        name: null,
        duration: 1,
        loop: "none",
        tracks: [
          {
            channel: { kind: "node", node: "actor", path: "translation" },
            times: [0, 1],
            values: [4, 0, 0, 14, 0, 0],
            interpolation: "linear",
          },
        ],
      },
    ];

    moving.shot.cameraMotion = {
      id: "camera-motion",
      name: null,
      duration: 1,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node: "camera", path: "translation" },
          times: [0, 1],
          values: [0, 0, 0, 5, 0, 0],
          interpolation: "linear",
        },
      ],
    };

    const planned: ReturnType<
      typeof deriveProductionSoundPlan
    > = deriveProductionSoundPlan({
      timeline: minimalTimeline(),
      contracts: new Map([["shot", minimalContract()]]),
      compiled: new Map([["shot", moving]]),
      propagationProfile: selectedProfile,
      acousticProfile,
    });

    selectedProfile.assumptions[0] = "mutated";

    acousticProfile.roomMappings[0]!.response = "mutated";

    assert.deepEqual({
        event: planned.events[0]!.propagation?.profile,
        assumption: planned.propagationProfile?.assumptions[0],
        response:
          planned.acousticProfile?.kind === "adopted-response"
            ? planned.acousticProfile.roomMappings[0]!.response
            : null,
      }, {
        event: "declared-air",
        assumption: "caller supplied the effective path length",
        response: "main",
      }, "planning derives the event receipt and snapshots selected profiles");

    const movingEvent = planned.events[0]!;
    assert.ok(test12ValuesClose(
        {
          emitterX: movingEvent.emitter.x,
          listenerX: movingEvent.listener.x,
          distance: movingEvent.distanceMeters,
          arrival: movingEvent.propagation?.arrivalFrame,
        },
        { emitterX: 6, listenerX: 1, distance: 5, arrival: 3 },
      ), "event-time motion samples both the emitter and listener before propagation");
  });
});
