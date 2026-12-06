import { AutoMovieEngineSound } from "@automovie/engine";
import type {
  IAutoMovieCompiledShotSource,
  IAutoMovieDeriveProductionSoundPlan,
  IAutoMovieFilmTimeline,
  IAutoMovieFilmTimelineSegment,
  IAutoMovieProductionSoundCue,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { productionSoundCompiled } from "../../../../test/src/support/engine/productionSoundCompiled";
import { productionSoundContract } from "../../../../test/src/support/engine/productionSoundContract";
import { productionSoundTimeline } from "../../../../test/src/support/engine/productionSoundTimeline";

/**
 * Adopted source cues follow picture events through trims and repeated shots.
 *
 * Scenarios:
 *
 * 1. The same contact lies on an excluded exclusive out, on an included in, and
 *    inside another occurrence. A negative cue offset preserves its attack
 *    alignment.
 * 2. Cues for fully trimmed events contribute no placement. Fixed cues and
 *    semantic events retain their legacy values when event cues are supplied.
 * 3. Missing shot, event, or asset references, duplicate ids, and invalid source
 *    or film spans refuse.
 * 4. Gain and fades follow the audio cue bounds even when the event is trimmed.
 * 5. Two shot and event pairs containing colons stay distinct, and two cues
 *    targeting one pair produce separate placements in authored cue order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the exclusive out and included in, signed cue lead, repeated placement, preserved legacy tracks and addressed admission failures.
 * @evidence contracts/development/testing.md#behavioral-verification The test plans a prepared picture without and with adopted event cues. It compares placed event frames, audio identity and trim, fixed cues and semantic events, then changes individual references and cue spans to exercise refusal. A separate two-shot cut cues different punctuated targets and layers cues on one target.
 * @evidence contracts/development/testing.md#independent-expectations The authored occurrence windows retain the contact at film frames 4 and 16 and exclude the occurrence whose tail is exclusive. At 20 fps, the separate cut's 0.2 s and 0.35 s samples give picture frames 4 and 37, before cue offsets. Fixed cues have the same original records in both plans.
 */
export function test_engine_film_production_sound_event_foley(): void {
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
    AutoMovieEngineSound.deriveProductionSoundPlan(input);
  const synced: IAutoMovieProductionSoundPlan =
    AutoMovieEngineSound.deriveProductionSoundPlan({
      ...input,
      eventCues: [
        cue,
        { ...cue, id: "trimmed-foley", event: "trimmed", offsetFrames: 0 },
      ],
    });
  const placements: IAutoMovieProductionSoundCue[] = synced.cues.slice(
    timeline.tracks.audio.length,
  );
  TestValidator.equals(
    "a contact cue follows both retained starts and honors signed lead",
    placements.map(
      (placement: IAutoMovieProductionSoundCue): number => placement.startFrame,
    ),
    [2, 14],
  );
  TestValidator.predicate(
    "repeated placements own unique ids and retain the same source trim",
    new Set(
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
      ),
  );
  TestValidator.equals(
    "fixed cues preserve order and complete payload",
    synced.cues.slice(0, timeline.tracks.audio.length),
    fixed.cues,
  );
  TestValidator.equals(
    "the picture contact belongs to the two retained occurrences",
    synced.events
      .filter(
        (event: IAutoMovieProductionSoundEvent): boolean =>
          event.event === "contact",
      )
      .map((event: IAutoMovieProductionSoundEvent): number => event.frame),
    [4, 16],
  );
  TestValidator.equals(
    "semantic events keep their own placement",
    synced.events,
    fixed.events,
  );

  const targets: readonly [shotId: string, eventId: string, time: number][] = [
    ["cut", "part:hit", 0.2],
    ["cut:part", "hit", 0.35],
  ];
  const contract = productionSoundContract();
  const layered: IAutoMovieProductionSoundPlan =
    AutoMovieEngineSound.deriveProductionSoundPlan({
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
  TestValidator.equals(
    "punctuated targets stay distinct and layered cues retain mix identities",
    layered.cues
      .slice(timeline.tracks.audio.length)
      .map(({ id, startFrame }) => ({ id, startFrame })),
    [
      { id: '["recorded\\"hit","1:cut:part:hit"]', startFrame: 35 },
      { id: '["recorded-contact","0:cut:part:hit"]', startFrame: 2 },
      { id: '["layer","0:cut:part:hit"]', startFrame: 5 },
    ],
  );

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
    TestValidator.predicate(
      name,
      throwsError(
        (): IAutoMovieProductionSoundPlan =>
          AutoMovieEngineSound.deriveProductionSoundPlan({
            ...input,
            eventCues: [{ ...cue, ...changes }],
          }),
        ['"recorded-contact"', diagnostic],
      ),
    );
  TestValidator.predicate(
    "a declaration without a realized sample refuses",
    throwsError(
      (): IAutoMovieProductionSoundPlan =>
        AutoMovieEngineSound.deriveProductionSoundPlan({
          ...input,
          compiled: new Map([[shot.shot, { ...compiled, eventSamples: [] }]]),
          eventCues: [cue],
        }),
      ['"recorded-contact"', "declared and realized"],
    ),
  );
  TestValidator.predicate(
    "duplicate authored cue identity refuses",
    throwsError(
      (): IAutoMovieProductionSoundPlan =>
        AutoMovieEngineSound.deriveProductionSoundPlan({
          ...input,
          eventCues: [cue, cue],
        }),
      ['"recorded-contact"', "repeats an authored cue id"],
    ),
  );
}
