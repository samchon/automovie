import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { nclose, throwsError } from "@automovie/config";
import { IAutoMovieCompiledEffect, IAutoMovieCompiledFilmEffect, type IAutoMovieCompiledShotSource, type IAutoMovieContactReceipt, type IAutoMovieEffectRecipe, type IAutoMovieEffectSample, type IAutoMovieFilmEffectClock, type IAutoMovieFilmEffectCurrentIdentity, IAutoMovieFilmTimeline, IAutoMovieFilmTimelineSegment, type IAutoMovieGeometryQuery, type IAutoMovieProductionDesign, type IAutoMovieProductionFilmEffectSample, IAutoMovieProductionFrameRate, type IAutoMovieQuaternion, type IAutoMovieSceneNode, IAutoMovieShotContract, IAutoMovieShotEffectCue, type IAutoMovieShotEffectFilmInterval, type IAutoMovieVector3, IAutoMovieWorldDesign, IAutoMovieWorldEffectZone } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineGeometryObservation } from "../geometry/AutoMovieEngineGeometryObservation";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import { createModel } from "../internal/test/engine/createModel";
import { filmEffectCue } from "../internal/test/engine/filmEffectCue";
import { filmEffectIdentity } from "../internal/test/engine/filmEffectIdentity";
import { filmEffectRecipe } from "../internal/test/engine/filmEffectRecipe";
import { filmEffectRefusal } from "../internal/test/engine/filmEffectRefusal";
import { filmEffectTimeline } from "../internal/test/engine/filmEffectTimeline";
import { filmEffectWorld } from "../internal/test/engine/filmEffectWorld";
import { filmEffectZone } from "../internal/test/engine/filmEffectZone";
import { materializedFilmEffects } from "../internal/test/engine/materializedFilmEffects";
import { nodeCanonicalDigest } from "../internal/test/engine/nodeCanonicalDigest";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";
import { resealFilmEffect } from "../internal/test/engine/resealFilmEffect";
import { shotContractFixture } from "../internal/test/engine/shotContractFixture";
import { AutoMovieEnginePhysics } from "../physics/AutoMovieEnginePhysics";
import { AutoMovieEngineCanonicalJson } from "../text/AutoMovieEngineCanonicalJson";
import { AutoMovieEngineEffect } from "./AutoMovieEngineEffect";
import { AutoMovieEngineFilmEffectRuntimeError } from "./AutoMovieEngineFilmEffectRuntimeError";

/** Materialize a timeline's cues at 24 fps against a world. */
function materialize(
  timeline: IAutoMovieFilmTimeline,
  world: IAutoMovieWorldDesign = filmEffectWorld(),
  effects: IAutoMovieFilmTimeline["tracks"]["effects"] = timeline.tracks.effects,
): IAutoMovieCompiledFilmEffect[] {
  return AutoMovieEngineEffect.materializeProductionFilmEffects({
    identity: filmEffectIdentity(timeline),
    frameRate: 24,
    world,
    effects,
  });
}

/** Assert that a task throws the runtime error with the given code. */
function refuses(task: () => unknown, code: string): void {
  assert.throws(
    task,
    (error: unknown): boolean =>
      error instanceof AutoMovieEngineFilmEffectRuntimeError && error.code === code,
  );
}

describe("AutoMovieEngineEffect.estimateProductionFilmFrame", (): void => {
  test("is round(seconds * numerator / denominator) floored at 0", (): void => {
    const film = { numerator: 24, denominator: 1 };
    const ntsc = { numerator: 30, denominator: 1001 };
    assert.equal(AutoMovieEngineEffect.estimateProductionFilmFrame(1.5, film, Math.round), 36);
    assert.deepEqual(
      [
        AutoMovieEngineEffect.estimateProductionFilmFrame(0.51, ntsc, Math.floor),
        AutoMovieEngineEffect.estimateProductionFilmFrame(0.51, ntsc, Math.ceil),
      ],
      [0, 1],
      "the rounding is the caller's",
    );
    assert.equal(AutoMovieEngineEffect.estimateProductionFilmFrame(-3, film, Math.floor), 0);
    assert.equal(
      AutoMovieEngineEffect.estimateProductionFilmFrame(Number.MAX_SAFE_INTEGER, film, Math.floor),
      null,
      "past the safe range",
    );
  });
});

describe("AutoMovieEngineEffect.productionFilmEffectFrameRate", (): void => {
  test("reduces a rate to lowest terms and refuses a zero numerator with the caller's code", (): void => {
    assert.deepEqual(
      AutoMovieEngineEffect.productionFilmEffectFrameRate(24, "film-effect-input-invalid"),
      { numerator: 24, denominator: 1 },
    );
    assert.deepEqual(
      AutoMovieEngineEffect.productionFilmEffectFrameRate(
        { numerator: 60, denominator: 4 },
        "film-effect-input-invalid",
      ),
      { numerator: 15, denominator: 1 },
    );
    refuses(
      () =>
        AutoMovieEngineEffect.productionFilmEffectFrameRate(
          { numerator: 0, denominator: 1 },
          "film-effect-runtime-invalid",
        ),
      "film-effect-runtime-invalid",
    );
  });
});

describe("AutoMovieEngineEffect.sortProductionFilmEffectCues", (): void => {
  test("orders by start frame then code-unit id without changing the input", (): void => {
    const input = [
      filmEffectCue({ id: "a", startFrame: 6 }),
      filmEffectCue({ id: "a", startFrame: 0 }),
      filmEffectCue({ id: "B", startFrame: 6 }),
    ];
    assert.deepEqual(
      AutoMovieEngineEffect.sortProductionFilmEffectCues(input).map(
        (cue): string => `${cue.startFrame}${cue.id}`,
      ),
      ["0a", "6B", "6a"],
    );
    assert.deepEqual(
      input.map((cue): number => cue.startFrame),
      [6, 0, 6],
    );
  });
});

describe("AutoMovieEngineEffect.materializeProductionFilmEffects", (): void => {
  test("compiles out-of-order cues into start-ordered runtimes on the film clock", (): void => {
    // Haze covers frames 0..6 and mist 12..24 at 24 fps, given mist first.
    const runtimes = materialize(filmEffectTimeline());
    assert.deepEqual(
      runtimes.map((runtime): string => runtime.effect.id),
      ["haze", "mist"],
    );
    assert.deepEqual(
      runtimes.map((runtime): number[] => [runtime.startFrame, runtime.endFrame]),
      [
        [0, 6],
        [12, 24],
      ],
    );
    assert.deepEqual([runtimes[1]!.effect.start, runtimes[1]!.effect.end], [0.5, 1]);
    assert.deepEqual(
      [runtimes[0]!.owner, runtimes[0]!.clock, runtimes[0]!.frameRate],
      ["film", "timeline-frame", { numerator: 24, denominator: 1 }],
    );
  });

  test("refuses a repeated cue id and a missing zone", (): void => {
    refuses(
      () => materialize(filmEffectTimeline([filmEffectCue(), filmEffectCue({ startFrame: 30 })])),
      "film-effect-input-invalid",
    );
    refuses(
      () => materialize(filmEffectTimeline([filmEffectCue({ zone: "nowhere" })])),
      "film-effect-zone-missing",
    );
  });

  test("reads each unreferenced catalog id once and leaves the runtimes unchanged", (): void => {
    const timeline = filmEffectTimeline();
    const world = filmEffectWorld();
    const ordinary = materialize(timeline, world);
    const count: number = 24;
    let recipeReads: number = 0;
    let zoneReads: number = 0;
    for (let index: number = 0; index < count; ++index) {
      const recipe: IAutoMovieEffectRecipe = {
        ...filmEffectRecipe(),
        get id(): string {
          ++recipeReads;
          return `unused-recipe-${index}`;
        },
      };
      const zone: IAutoMovieWorldEffectZone = {
        ...filmEffectZone(`unused-zone-${index}`),
        get id(): string {
          ++zoneReads;
          return `unused-zone-${index}`;
        },
      };
      world.effectRecipes.push(recipe);
      world.effectZones.push(zone);
    }
    const expanded = materialize(timeline, world);
    assert.deepEqual([recipeReads, zoneReads], [count, count]);
    assert.deepEqual(
      expanded.map((runtime): string => runtime.digest),
      ordinary.map((runtime): string => runtime.digest),
    );
  });

  test("validates the cue domain before id uniqueness, and uniqueness before zones", (): void => {
    const timeline = filmEffectTimeline();
    assert.throws(
      () =>
        materialize(timeline, filmEffectWorld(), [
          filmEffectCue(),
          filmEffectCue({ startFrame: 30, durationFrames: 0 }),
        ]),
      { message: /Film effect cue "mist" has an invalid recipe, frame interval, or intensity\./ },
    );
    assert.throws(
      () =>
        materialize(timeline, filmEffectWorld(), [
          filmEffectCue(),
          filmEffectCue({ startFrame: 30, zone: "nowhere" }),
        ]),
      { message: /Film effect cue id "mist" must be unique\./ },
    );
  });
});

describe("AutoMovieEngineEffect.sampleProductionFilmEffects", (): void => {
  test("returns a copied runtime beside each sample and refuses negative frames and stale identities", (): void => {
    const timeline = filmEffectTimeline();
    const identity: IAutoMovieFilmEffectCurrentIdentity = filmEffectIdentity(timeline);
    const effects = materialize(timeline);
    const samples = AutoMovieEngineEffect.sampleProductionFilmEffects({
      identity,
      effects,
      timelineFrame: 18,
    });
    assert.deepEqual(
      samples.map((entry) => entry.runtime),
      effects,
    );
    assert.ok(samples.every((entry, index): boolean => entry.runtime !== effects[index]));
    refuses(
      () => AutoMovieEngineEffect.sampleProductionFilmEffects({ identity, effects, timelineFrame: -1 }),
      "film-effect-input-invalid",
    );
    refuses(
      () =>
        AutoMovieEngineEffect.sampleProductionFilmEffects({
          identity: { ...identity, editFingerprint: `sha256:${"1".repeat(64)}` },
          effects,
          timelineFrame: 18,
        }),
      "film-effect-runtime-stale",
    );
  });
});

describe("AutoMovieEngineEffect shot-to-film mapping", (): void => {
  // One segment shows shot "shot" frames 0..48 at film frames 0..48, 24 fps.
  test("maps a shot time to its film frame, or null when the film does not show it", (): void => {
    const timeline = filmEffectTimeline();
    const frame = (shot: string, time: number): number | null =>
      AutoMovieEngineEffect.productionFilmFrameForShotTime({ timeline, shot, time });
    assert.deepEqual(
      [frame("shot", 0.5), frame("shot", 0), frame("shot", -1), frame("shot", 3), frame("other", 0.5)],
      [12, 0, null, null, null],
    );
  });

  test("projects shot effect intervals onto the shown film frames", (): void => {
    assert.deepEqual(
      AutoMovieEngineEffect.projectProductionShotEffectFilmIntervals({
        timeline: filmEffectTimeline(),
        shots: [
          {
            id: "shot",
            effects: [
              { id: "a", zone: "yard", start: 0.5, end: 1 },
              { id: "b", zone: "yard", start: 1.5, end: 3 },
              { id: "c", zone: "yard", start: 4, end: 5 },
            ],
          },
        ],
      }),
      [
        { cue: "a", shot: "shot", zone: "yard", startFrame: 12, endFrame: 24 },
        { cue: "b", shot: "shot", zone: "yard", startFrame: 36, endFrame: 48 },
      ],
    );
  });
});

describe("AutoMovieEngineEffect compiled streams", (): void => {
  /**
   * Effect streams preserve their owner protocol, ordered cue identity and
   * independent input data.
   *
   * Scenarios:
   *
   * 1. Materialize sorted cues, skip unresolved zones/recipes and preserve optional
   *    events.
   * 2. Check shot/film domain-separated seeds, canonical digests and requested
   *    clocks.
   * 3. Mutate emitted bounds, recipe and intensity without changing authored inputs.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify sorted declared cues, missing binding cases, shot and film identity, and independent output data.
   * @evidence contracts/development/testing.md#behavioral-verification The test materializes effects under both ownership protocols and observes order, seeds, digests, event references and clocks. It mutates the returned bounds, recipe and intensity, then checks the original input.
   * @evidence contracts/development/testing.md#independent-expectations The authored cue IDs and protocol inputs establish the expected order, selected resources and independent digest. Distinct shot and film domains require their distinct seeds. A returned copy must preserve the original authored records after mutation.
   */
  test("effect streams preserve their owner protocol, ordered cue identity and independent input data", (): void => {
    const contract: IAutoMovieShotContract = shotContractFixture("shot-1");
    const world: IAutoMovieWorldDesign = {
      ...filmEffectWorld(),
      effectZones: [
        filmEffectZone("yard"),
        filmEffectZone("gate", "fog-recipe", 5),
        filmEffectZone("ruin", "missing-recipe", 9),
      ],
    };
    const cues: IAutoMovieShotEffectCue[] = [
      { id: "b", zone: "gate", start: 1, end: 2, intensity: { from: 0, to: 1 } },
      {
        id: "a",
        zone: "yard",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 0.5 },
        event: "door-opens",
      },
      {
        id: "lost",
        zone: "moat",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 1 },
      },
      {
        id: "orphan",
        zone: "ruin",
        start: 0,
        end: 1,
        intensity: { from: 1, to: 1 },
      },
    ];

    const shot: IAutoMovieCompiledEffect[] =
      AutoMovieEngineEffect.materializeCompiledEffects({
        type: "shot",
        world,
        contract,
        fixedStepSeconds: 1 / 30,
        cues,
      });
    assert.deepEqual(shot.map(
        (
          stream: IAutoMovieCompiledEffect,
        ): {
          id: string;
          zone: string;
          kind: IAutoMovieCompiledEffect["kind"];
          event: string | null;
          window: number[];
          step: number;
        } => ({
          id: stream.id,
          zone: stream.zone,
          kind: stream.kind,
          event: stream.event ?? null,
          window: [stream.start, stream.end],
          step: stream.fixedStepDuration,
        }),
      ), [
        {
          id: "a",
          zone: "yard",
          kind: "fog",
          event: "door-opens",
          window: [0, 1],
          step: 1 / 30,
        },
        {
          id: "b",
          zone: "gate",
          kind: "fog",
          event: null,
          window: [1, 2],
          step: 1 / 30,
        },
      ], "shot streams are ordered, filtered, and carry their event");
    function zoneSeed(id: string): number {
      return world.effectZones.find(
        (zone: IAutoMovieWorldEffectZone): boolean => zone.id === id,
      )!.seed;
    }
    assert.deepEqual(shot.map((stream: IAutoMovieCompiledEffect): (string | number)[] => [
        stream.seed,
        stream.digest,
      ]), shot.map((stream: IAutoMovieCompiledEffect): (string | number)[] => [
        Number.parseInt(
          nodeCanonicalDigest({
            protocol: "automovie.effect-stream.v1",
            shot: "shot-1",
            cue: stream.id,
            recipeSeed: 7,
            zoneSeed: zoneSeed(stream.zone),
          }).slice(7, 20),
          16,
        ),
        nodeCanonicalDigest({ ...stream, digest: undefined }),
      ]), "shot seeds and digests follow the shot stream protocol");
    shot[0]!.bounds.min.x = 99;
    shot[0]!.recipe.seed = 99;
    shot[0]!.intensity.from = 99;
    assert.deepEqual([
        world.effectZones[0]!.bounds.min.x,
        world.effectRecipes[0]!.seed,
        cues[1]!.intensity.from,
      ], [-1, 7, 1], "emitted data does not alias the authored world or cue");

    const owner: { production: string; film: string } = {
      production: "p",
      film: "f",
    };
    const film: IAutoMovieCompiledEffect =
      AutoMovieEngineEffect.materializeCompiledEffects({
        type: "film",
        world,
        seedOwner: owner,
        fixedStepSeconds: 0.125,
        cues: [cues[1]!],
      })[0]!;
    assert.deepEqual([film.seed, film.fixedStepDuration, film.digest], [
        Number.parseInt(
          nodeCanonicalDigest({
            protocol: "automovie.film-effect-seed.v1",
            owner,
            cue: "a",
            recipe: filmEffectRecipe(),
            zone: filmEffectZone("yard"),
          }).slice(7, 20),
          16,
        ),
        0.125,
        nodeCanonicalDigest({ ...film, digest: undefined }),
      ], "film streams follow the film seed protocol and the supplied step");
    assert.deepEqual(film.seed === shot[0]!.seed, false, "owners separate seeds");
  });
});

describe("AutoMovieEngineEffect.productionFilmEffectEditFingerprint", (): void => {
  /**
   * The effect edit digest follows normalized edit fields and excludes builder
   * provenance.
   *
   * Scenarios:
   *
   * 1. Compare a literal canonical edit record with the engine digest using Node
   *    SHA-256.
   * 2. Changing builder provenance preserves the digest.
   * 3. Changing edit length, segment source, effect intensity or rational rate
   *    changes it.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify which normalized edit fields affect the digest and the builder metadata that does not.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls the public edit fingerprint, compares it with Node SHA-256 over a fixture-built canonical record, and changes one edit field or builder at a time.
   * @evidence contracts/development/testing.md#independent-expectations The fixture independently assembles the protocol fields before using the canonical JSON serializer and Node hash. Altering total frames, segment source, intensity or rate changes that payload. Builder identity is outside the record.
   */
  test("the effect edit digest follows normalized edit fields and excludes builder provenance", (): void => {
    function nodeProtocolDigest(timeline: IAutoMovieFilmTimeline): string {
      return `sha256:${createHash("sha256")
        .update(
          AutoMovieEngineCanonicalJson.canonicalize({
            protocol: "automovie.production-render-edit.v2",
            id: timeline.id,
            fps: timeline.fps,
            frameRate: timeline.frameRate,
            totalFrames: timeline.totalFrames,
            segments: timeline.segments,
            omissions: timeline.omissions,
            tracks: timeline.tracks,
          }),
          "utf8",
        )
        .digest("hex")}`;
    }
    const minimal: IAutoMovieFilmTimeline = {
      ...filmEffectTimeline([]),
      id: "f",
      totalFrames: 1,
      segments: [],
    };
    const text: string =
      '{"fps":24,"id":"f","omissions":[],"protocol":"automovie.production-render-edit.v2","segments":[],"totalFrames":1,"tracks":{"audio":[],"captions":[],"effects":[]}}';
    assert.deepEqual([
        AutoMovieEngineEffect.productionFilmEffectEditFingerprint(minimal),
        nodeProtocolDigest(minimal),
      ], [
        `sha256:${createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")}`,
        `sha256:${createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex")}`,
      ], "a minimal edit hashes its hand-written canonical protocol text");

    const base: IAutoMovieFilmTimeline = filmEffectTimeline();
    const fingerprint: string =
      AutoMovieEngineEffect.productionFilmEffectEditFingerprint(base);
    assert.deepEqual(fingerprint, nodeProtocolDigest(base), "a full edit has one fingerprint through the engine and through Node");
    assert.deepEqual({
        compileInput:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            inputFingerprint: `sha256:${"e".repeat(64)}`,
          }) === fingerprint,
        sourceDigest:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            sourceDigest: `sha256:${"e".repeat(64)}`,
          }) === fingerprint,
        builder:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            builder: "other",
          }) === fingerprint,
        totalFrames:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            totalFrames: 49,
          }) === fingerprint,
        sourceFrame:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            segments: [{ ...base.segments[0]!, sourceInFrame: 1 }],
          }) === fingerprint,
        intensity:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            tracks: {
              ...base.tracks,
              effects: [
                filmEffectCue({ intensity: 0.25 }),
                base.tracks.effects[1]!,
              ],
            },
          }) === fingerprint,
        frameRate:
          AutoMovieEngineEffect.productionFilmEffectEditFingerprint({
            ...base,
            frameRate: { numerator: 24, denominator: 1 },
          }) === fingerprint,
      }, {
        compileInput: true,
        sourceDigest: true,
        builder: true,
        totalFrames: false,
        sourceFrame: false,
        intensity: false,
        frameRate: false,
      }, "only edit fields move the fingerprint");
  });
});

describe("AutoMovieEngineEffect production materialization", (): void => {
  /** Each film cue's id, zone, start and end frame and constant intensity. */
  const EXPECTED_CUES: ReadonlyArray<[string, string, number, number, number]> = [
    ["haze", "gate", 0, 6, 1],
    ["mist", "yard", 12, 24, 0.5],
    ["dew", "yard", 24, 30, 0.5],
  ];

  /**
   * Exact in binary64: integer frame products fit and both sides round the same
   * quotient once.
   */
  const FRAME_SECONDS_TOLERANCE: number = 0;

  /**
   * Film cue materialization enforces current identity, rational clock and
   * exclusive zone ownership.
   *
   * Scenarios:
   *
   * 1. Check canonical ordering, identity, frames, rational seconds, protocol
   *    seeds/digests and reader acceptance.
   * 2. Refuse an invalid fingerprint/rate, duplicate world ids, malformed
   *    intervals/cues and missing zone/recipe.
   * 3. Distinguish same-zone overlap from touching intervals or different zones, and
   *    preserve only declared runtime fields.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify admitted clock and effect protocol, independently invalid fields and exclusive ownership within each zone.
   * @evidence contracts/development/testing.md#behavioral-verification The test materializes the supplied world, edit and film cues, checks canonical runtime entries and runs the verifier on them. It varies one cross-reference, interval, identity or clock premise at a time.
   * @evidence contracts/development/testing.md#independent-expectations The authored boundaries and rational rate determine seconds and frame ownership. Two intervals in one zone cannot overlap. A shared endpoint or separate zone gives a neighboring valid claim. The known selected protocol fields determine the canonical digest and clock values.
   */
  test("film cue materialization enforces current identity, rational clock and exclusive zone ownership", (): void => {
    const timeline: IAutoMovieFilmTimeline = filmEffectTimeline([
      filmEffectCue(),
      filmEffectCue({
        id: "haze",
        zone: "gate",
        startFrame: 0,
        durationFrames: 6,
        intensity: 1,
      }),
      filmEffectCue({ id: "dew", startFrame: 24, durationFrames: 6 }),
    ]);
    const identity: IAutoMovieFilmEffectCurrentIdentity =
      filmEffectIdentity(timeline);
    function materialize(
      overrides: Partial<
        Parameters<
          typeof AutoMovieEngineEffect.materializeProductionFilmEffects
        >[0]
      >,
    ): IAutoMovieCompiledFilmEffect[] {
      return AutoMovieEngineEffect.materializeProductionFilmEffects({
        identity,
        frameRate: 24,
        world: filmEffectWorld(),
        effects: timeline.tracks.effects,
        ...overrides,
      });
    }
    const output: IAutoMovieCompiledFilmEffect[] = materialize({});
    function zoneOf(id: string): IAutoMovieWorldEffectZone {
      return filmEffectWorld().effectZones.find(
        (zone: IAutoMovieWorldEffectZone): boolean => zone.id === id,
      )!;
    }

    assert.deepEqual(output.map(
        (
          runtime: IAutoMovieCompiledFilmEffect,
        ): {
          id: string;
          zone: string;
          owner: (string | number)[];
          identity: string[];
          rate: IAutoMovieProductionFrameRate;
          frames: number[];
          intensity: { from: number; to: number };
        } => ({
          id: runtime.effect.id,
          zone: runtime.effect.zone,
          owner: [runtime.version, runtime.owner, runtime.clock],
          identity: [
            runtime.production,
            runtime.film,
            runtime.compileFingerprint,
            runtime.editFingerprint,
          ],
          rate: runtime.frameRate,
          frames: [runtime.startFrame, runtime.endFrame],
          intensity: runtime.effect.intensity,
        }),
      ), EXPECTED_CUES.map(
        ([id, zone, start, end, intensity]: [
          string,
          string,
          number,
          number,
          number,
        ]): {
          id: string;
          zone: string;
          owner: (string | number)[];
          identity: string[];
          rate: { numerator: number; denominator: number };
          frames: number[];
          intensity: { from: number; to: number };
        } => ({
          id,
          zone,
          owner: [1, "film", "timeline-frame"],
          identity: [
            "production",
            "film",
            timeline.inputFingerprint,
            identity.editFingerprint,
          ],
          rate: { numerator: 24, denominator: 1 },
          frames: [start, end],
          intensity: { from: intensity, to: intensity },
        }),
      ), "cues become ordered runtimes on their integer frame clock");
    assert.ok(output.every(
        (runtime: IAutoMovieCompiledFilmEffect, index: number): boolean => {
          const [, , start, end]: (typeof EXPECTED_CUES)[number] =
            EXPECTED_CUES[index]!;
          return (
            nclose(runtime.effect.start, start / 24, FRAME_SECONDS_TOLERANCE) &&
            nclose(runtime.effect.end, end / 24, FRAME_SECONDS_TOLERANCE) &&
            nclose(
              runtime.effect.fixedStepDuration,
              1 / 24,
              FRAME_SECONDS_TOLERANCE,
            )
          );
        },
      ), "every projected second is on the same frame clock");
    assert.deepEqual(output.map((runtime: IAutoMovieCompiledFilmEffect): (string | number)[] => [
        runtime.effect.seed,
        runtime.effect.digest,
        runtime.digest,
      ]), output.map((runtime: IAutoMovieCompiledFilmEffect): (string | number)[] => [
        Number.parseInt(
          nodeCanonicalDigest({
            protocol: "automovie.film-effect-seed.v1",
            owner: { production: "production", film: "film" },
            cue: runtime.effect.id,
            recipe: filmEffectRecipe(),
            zone: zoneOf(runtime.effect.zone),
          }).slice(7, 20),
          16,
        ),
        nodeCanonicalDigest({ ...runtime.effect, digest: undefined }),
        nodeCanonicalDigest({ ...runtime, digest: undefined }),
      ]), "seeds and digests are the documented protocol through node:crypto");
    assert.deepEqual(filmEffectRefusal((): void =>
        AutoMovieEngineEffect.verifyProductionFilmEffectPopulation({
          timeline,
          effects: output,
        }),
      ), "accepted", "the written population verifies against its timeline");

    assert.deepEqual(materialize({
        effects: [
          filmEffectCue({
            id: "a",
            zone: "gate",
            startFrame: 0,
            durationFrames: 6,
          }),
          filmEffectCue({ id: "B", startFrame: 0, durationFrames: 6 }),
        ],
      }).map(
        (runtime: IAutoMovieCompiledFilmEffect): string => runtime.effect.id,
      ), ["B", "a"], "cues starting on one frame are ordered by code-unit id, not collation");

    const rational: IAutoMovieProductionFrameRate = {
      numerator: 30000,
      denominator: 1001,
    };
    const rationalRuntime: IAutoMovieCompiledFilmEffect = materialize({
      frameRate: rational,
      effects: [filmEffectCue({ startFrame: 3, durationFrames: 2 })],
    })[0]!;
    assert.deepEqual(rationalRuntime.frameRate, rational, "the reduced rational frame rate");
    assert.ok(nclose(
        rationalRuntime.effect.start,
        3003 / 30000,
        FRAME_SECONDS_TOLERANCE,
      ) &&
        nclose(
          rationalRuntime.effect.end,
          5005 / 30000,
          FRAME_SECONDS_TOLERANCE,
        ) &&
        nclose(
          rationalRuntime.effect.fixedStepDuration,
          1001 / 30000,
          FRAME_SECONDS_TOLERANCE,
        ), "a rational clock yields the authored rational bounds");

    function refuse(
      overrides: Partial<
        Parameters<
          typeof AutoMovieEngineEffect.materializeProductionFilmEffects
        >[0]
      >,
    ): string {
      return filmEffectRefusal((): IAutoMovieCompiledFilmEffect[] =>
        materialize(overrides),
      );
    }
    assert.deepEqual([
        refuse({ identity: { ...identity, compileFingerprint: "sha256:c" } }),
        refuse({ frameRate: 0 }),
        refuse({ frameRate: { numerator: 0, denominator: 1 } }),
      ], Array.from({ length: 3 }, (): string => "film-effect-input-invalid"), "a malformed identity or rate is refused as input");
    function world(
      patch: Partial<
        Pick<IAutoMovieWorldDesign, "effectRecipes" | "effectZones">
      >,
    ): IAutoMovieWorldDesign {
      return { ...filmEffectWorld(), ...patch };
    }
    assert.deepEqual([
        refuse({
          world: world({
            effectRecipes: [filmEffectRecipe(), filmEffectRecipe()],
          }),
        }),
        refuse({
          world: world({
            effectZones: [filmEffectZone("yard"), filmEffectZone("yard")],
          }),
        }),
      ], Array.from({ length: 2 }, (): string => "film-effect-input-invalid"), "duplicated world ids are refused");

    const interval: IAutoMovieShotEffectFilmInterval = {
      cue: "shot-cue",
      shot: "shot",
      zone: "moat",
      startFrame: 30,
      endFrame: 36,
    };
    assert.deepEqual([{ startFrame: -1 }, { endFrame: 30 }, {}].map(
        (
          patch:
            | {
                cue: string;
                shot?: undefined;
                zone?: undefined;
                startFrame?: undefined;
                endFrame?: undefined;
              }
            | {
                shot: string;
                cue?: undefined;
                zone?: undefined;
                startFrame?: undefined;
                endFrame?: undefined;
              }
            | {
                zone: string;
                cue?: undefined;
                shot?: undefined;
                startFrame?: undefined;
                endFrame?: undefined;
              }
            | {
                startFrame: number;
                cue?: undefined;
                shot?: undefined;
                zone?: undefined;
                endFrame?: undefined;
              }
            | {
                endFrame: number;
                cue?: undefined;
                shot?: undefined;
                zone?: undefined;
                startFrame?: undefined;
              }
            | {
                cue?: undefined;
                shot?: undefined;
                zone?: undefined;
                startFrame?: undefined;
                endFrame?: undefined;
              },
        ): string => refuse({ shotEffects: [{ ...interval, ...patch }] }),
      ), [
        ...Array.from({ length: 2 }, (): string => "film-effect-input-invalid"),
        "accepted",
      ], "a malformed shot interval is refused and a valid one accepted");

    function cue(
      patch: Partial<{
        id: string;
        recipe: "world-zone";
        zone: string;
        startFrame: number;
        durationFrames: number;
        intensity: number;
      }>,
    ): string {
      return refuse({ effects: [filmEffectCue(patch)] });
    }
    assert.deepEqual([
        cue({ startFrame: -1 }),
        cue({ durationFrames: 0 }),
        cue({ startFrame: Number.MAX_SAFE_INTEGER, durationFrames: 1 }),
        cue({ intensity: -0.1 }),
        cue({ intensity: 1.1 }),
        cue({ intensity: 0 }),
        cue({ intensity: 1 }),
        refuse({
          effects: [
            filmEffectCue(),
            filmEffectCue({ zone: "gate", startFrame: 30 }),
          ],
        }),
      ], [
        ...Array.from({ length: 5 }, (): string => "film-effect-input-invalid"),
        "accepted",
        "accepted",
        "film-effect-input-invalid",
      ], "a malformed cue is refused and the intensity bounds are accepted");
    assert.deepEqual([
        cue({ zone: "moat" }),
        refuse({
          effects: [filmEffectCue()],
          world: world({ effectZones: [filmEffectZone("yard", "smoke-recipe")] }),
        }),
      ], ["film-effect-zone-missing", "film-effect-recipe-missing"], "a missing zone and a missing recipe keep their own codes");

    assert.deepEqual({
        sameZone: throwsError(
          (): IAutoMovieCompiledFilmEffect[] =>
            materialize({
              effects: [
                filmEffectCue(),
                filmEffectCue({ id: "fog", startFrame: 18 }),
              ],
            }),
          'Film effect cues "mist" and "fog" both own zone "yard" during frames 18..24.',
        ),
        otherZone: refuse({
          effects: [
            filmEffectCue(),
            filmEffectCue({ id: "fog", zone: "gate", startFrame: 18 }),
          ],
        }),
      }, { sameZone: true, otherZone: "accepted" }, "overlapping film cues on one zone are refused naming the frames");
    assert.deepEqual({
        overlapping: throwsError(
          (): IAutoMovieCompiledFilmEffect[] =>
            materialize({
              effects: [filmEffectCue()],
              shotEffects: [
                { ...interval, zone: "yard", startFrame: 20, endFrame: 26 },
              ],
            }),
          'Film effect cue "mist" and shot effect cue "shot-cue" on shot "shot" both own zone "yard" during frames 20..24.',
        ),
        touching: [
          { startFrame: 24, endFrame: 30 },
          { startFrame: 0, endFrame: 12 },
          { startFrame: 30, endFrame: 36 },
        ].map((frames: { startFrame: number; endFrame: number }): string =>
          refuse({
            effects: [filmEffectCue()],
            shotEffects: [{ ...interval, zone: "yard", ...frames }],
          }),
        ),
      }, { overlapping: true, touching: ["accepted", "accepted", "accepted"] }, "a film cue overlapping a shot interval on its zone is refused");

    // An identity carrying a field it does not declare persists the very same
    // runtime, digest included, as the declared identity alone: the whole
    // record is compared, so a leaked field is a difference.
    const noted: typeof identity & { note: string } = {
      ...identity,
      note: "not an identity field",
    };
    assert.deepEqual(materialize({ identity: noted })[0]!, output[0]!, "only the four identity fields reach the persisted runtime");
  });
});

describe("AutoMovieEngineEffect particle expansion", (): void => {
  /**
   * A localized effect can widen by individual particle age and stop growing at
   * landing.
   *
   * Scenarios:
   *
   * 1. Grow staggered particles from their initial extent, independent of seek
   *    order.
   * 2. Keep an omitted endpoint at its seeded extent and stop a retained stain's
   *    growth at landing.
   * 3. Admit the lower and upper endpoints and refuse illegal sizes at
   *    materialization.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify seeded particle size, staggered age growth, stopped stain growth, replay and admitted endpoint limits.
   * @evidence contracts/development/testing.md#behavioral-verification The test materializes localized effects and samples their actual particles at different ages and in varying seek order. It contrasts omitted and explicit expansion endpoints and probes refused sizes at the materializer.
   * @evidence contracts/development/testing.md#independent-expectations The fixture onset and age difference imply different sizes for staggered particles. The seeded fixed size is 0.1 without an endpoint. A landed stain holds its authored 0.4 extent at both queried times, independently of subsequent elapsed time.
   */
  test("A localized effect can widen by individual particle age and stop growing at landing", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 0.5, z: 0 };
    function compile(
      end?: number,
      ballistic: boolean = false,
    ): IAutoMovieCompiledEffect {
      const recipe: IAutoMovieEffectRecipe = filmEffectRecipe();
      recipe.emission = { rate: 2, burst: 1, duration: 1 };
      recipe.particle.lifetime = { min: 1, max: 1 };
      recipe.particle.size = {
        min: 0.1,
        max: 0.1,
        ...(end === undefined ? {} : { end }),
      };
      recipe.motion = {
        wind: { x: 0, y: 0, z: 0 },
        rise: ballistic ? -1 : 1,
        turbulence: 0,
        ...(ballistic
          ? {
              ballistic: {
                gravity: 0,
                floor: 0,
                retainStains: true,
                stainSizeMultiplier: 2,
              },
            }
          : {}),
      };
      const [effect]: IAutoMovieCompiledEffect[] =
        AutoMovieEngineEffect.materializeCompiledEffects({
          type: "film",
          world: {
            effectRecipes: [recipe],
            effectZones: [
              {
                id: "outlet",
                recipe: recipe.id,
                seed: 11,
                bounds: { min: origin, max: origin },
              },
            ],
          },
          seedOwner: { production: "production", film: "film" },
          fixedStepSeconds: 0.25,
          cues: [
            {
              id: "release",
              zone: "outlet",
              start: 1,
              end: 3,
              intensity: { from: 1, to: 1 },
            },
          ],
        });
      return effect;
    }

    const expanding: IAutoMovieCompiledEffect = compile(0.3);
    const older: IAutoMovieEffectSample = AutoMovieEngineEffect.sample(
      expanding,
      1.75,
    );
    const halfway: IAutoMovieEffectSample = AutoMovieEngineEffect.sample(
      expanding,
      1.5,
    );
    assert.ok(older.particles.length === 2 &&
        halfway.particles.length === 2 &&
        nclose(older.particles[0].size, 0.25) &&
        nclose(older.particles[1].size, 0.15) &&
        nclose(halfway.particles[0].size, 0.2) &&
        nclose(halfway.particles[1].size, 0.1), "different birth times produce different extents at one seek");

    const fixed: IAutoMovieCompiledEffect = compile();
    const stain: IAutoMovieCompiledEffect = compile(0.3, true);
    assert.ok(nclose(AutoMovieEngineEffect.sample(fixed, 1.75).particles[0].size, 0.1) &&
        nclose(AutoMovieEngineEffect.sample(stain, 1.5).particles[0].size, 0.4) &&
        nclose(AutoMovieEngineEffect.sample(stain, 2.25).particles[0].size, 0.4), "legacy extent stays fixed and the retained stain keeps its landing extent");

    const endpoints: readonly [number, number][] = [
      [0.1, 0.1],
      [20, 10.05],
    ];
    for (const [end, halfwaySize] of endpoints)
      assert.ok(nclose(
          AutoMovieEngineEffect.sample(compile(end), 1.5).particles[0].size,
          halfwaySize,
        ), `endpoint ${end} m is accepted and used at half life`);
    for (const invalid of [0.09, 20.01, Infinity])
      assert.ok(throwsError((): void => {
          compile(invalid);
        }, "Invalid effect final particle extent"), `final extent ${invalid} fails materialization`);
  });
});

describe("AutoMovieEngineEffect.verifyProductionFilmEffectPopulation", (): void => {
  /**
   * The persisted effect population must match the complete current cue set.
   *
   * Scenarios:
   *
   * 1. Accept current, unchanged resealed and empty-track populations and ignore
   *    source provenance alone.
   * 2. Refuse missing, extra, empty or reordered entries.
   * 3. Refuse digest-valid field retargeting, malformed runtime version and
   *    inconsistent timeline clock.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name accepted current and unchanged resealed data and separately missing, reordered, retargeted or invalid persisted entries.
   * @evidence contracts/development/testing.md#behavioral-verification The test verifies controlled variations of a real effect population against the timeline, using both valid reseals and data whose digest was recomputed after a semantic change.
   * @evidence contracts/development/testing.md#independent-expectations The timeline's declared cue sequence sets the exact population and order, including an empty track. Rehashing changed field content can preserve digest consistency but cannot make it equal the current authored cue and clock.
   */
  test("the persisted effect population must match the complete current cue set", (): void => {
    const timeline: IAutoMovieFilmTimeline = filmEffectTimeline();
    const effects: IAutoMovieCompiledFilmEffect[] =
      materializedFilmEffects(timeline);
    const [haze, mist]: [
      IAutoMovieCompiledFilmEffect,
      IAutoMovieCompiledFilmEffect,
    ] = effects as [IAutoMovieCompiledFilmEffect, IAutoMovieCompiledFilmEffect];
    function verify(
      candidate: readonly IAutoMovieCompiledFilmEffect[],
      current: IAutoMovieFilmTimeline = timeline,
    ): string {
      return filmEffectRefusal((): void =>
        AutoMovieEngineEffect.verifyProductionFilmEffectPopulation({
          timeline: current,
          effects: candidate,
        }),
      );
    }

    assert.deepEqual([
        verify(effects),
        verify([], filmEffectTimeline([])),
        verify([haze, resealFilmEffect(mist, (): void => {})]),
        verify(effects, {
          ...timeline,
          sourceDigest: `sha256:${"9".repeat(64)}`,
        }),
      ], ["accepted", "accepted", "accepted", "accepted"], "the current population and its empty twin verify");
    assert.deepEqual([
        verify([haze]),
        verify([haze, mist, mist]),
        verify([]),
        verify([mist, haze]),
      ], [
        "film-effect-runtime-invalid",
        "film-effect-runtime-invalid",
        "film-effect-runtime-invalid",
        "film-effect-runtime-invalid",
      ], "an incomplete, extended, or reordered population is refused");

    const retargeted: Array<(draft: IAutoMovieCompiledFilmEffect) => void> = [
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.film = "other-film";
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.compileFingerprint = `sha256:${"e".repeat(64)}`;
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.editFingerprint = `sha256:${"f".repeat(64)}`;
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.frameRate = { numerator: 25, denominator: 1 };
        draft.effect.start = 12 / 25;
        draft.effect.end = 24 / 25;
        draft.effect.fixedStepDuration = 1 / 25;
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.id = "fog";
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.zone = "gate";
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.startFrame = 13;
        draft.effect.start = 13 / 24;
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.endFrame = 25;
        draft.effect.end = 25 / 24;
      },
      (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.intensity = { from: 0.75, to: 0.75 };
      },
    ];
    assert.deepEqual([
        ...retargeted.map(
          (mutate: (draft: IAutoMovieCompiledFilmEffect) => void): string =>
            verify([haze, resealFilmEffect(mist, mutate)]),
        ),
        verify(effects, {
          ...timeline,
          inputFingerprint: `sha256:${"e".repeat(64)}`,
        }),
        verify(effects, { ...timeline, totalFrames: 49 }),
      ], [...retargeted, "compile", "edit"].map(
        (): string => "film-effect-runtime-invalid",
      ), "a digest-valid runtime that differs from its cue or identity is refused");
    assert.deepEqual([
        verify([
          haze,
          resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
            (draft as { version: number }).version = 2;
          }),
        ]),
        verify(effects, {
          ...timeline,
          frameRate: { numerator: 25, denominator: 1 },
        }),
      ], ["film-effect-runtime-invalid", "film-effect-input-invalid"], "shape and clock refusals keep their own classes");
  });
});

describe("AutoMovieEngineEffect runtime sampling", (): void => {
  /**
   * Film sampling preserves half-open cue ownership and rejects stale or
   * malformed runtime data.
   *
   * Scenarios:
   *
   * 1. Sample inside/outside cue frames, reordered seeks, copied runtime and an
   *    empty population.
   * 2. Refuse malformed identity/frame/distance and distinguish stale owner
   *    identities.
   * 3. Refuse invalid versions, clocks, intervals, digests and canonical data while
   *    accepting an unchanged reseal.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify half-open cue support, seek independence, stale identities and malformed sealed/runtime fields.
   * @evidence contracts/development/testing.md#behavioral-verification The test samples a materialized film at direct frame positions and compares the resulting effects with known individual samples. It varies owner identity, frame, distance, schema, bounds and digest fields while exercising a valid reseal.
   * @evidence contracts/development/testing.md#independent-expectations The authored frame intervals include their first frame and exclude their tail. Equal accepted data can be resealed without changing which cues own a frame. The independent requested owner identity and timeline clock distinguish stale data from malformed field shapes.
   */
  test("film sampling preserves half-open cue ownership and rejects stale or malformed runtime data", (): void => {
    const timeline: IAutoMovieFilmTimeline = filmEffectTimeline();
    const identity: IAutoMovieFilmEffectCurrentIdentity =
      filmEffectIdentity(timeline);
    const effects: IAutoMovieCompiledFilmEffect[] =
      materializedFilmEffects(timeline);
    const [haze, mist]: [
      IAutoMovieCompiledFilmEffect,
      IAutoMovieCompiledFilmEffect,
    ] = effects as [IAutoMovieCompiledFilmEffect, IAutoMovieCompiledFilmEffect];
    function sample(
      timelineFrame: number,
      cameraDistance?: number | undefined,
      candidates: readonly IAutoMovieCompiledFilmEffect[] = effects,
      current: IAutoMovieFilmEffectCurrentIdentity = identity,
    ): IAutoMovieProductionFilmEffectSample[] {
      return AutoMovieEngineEffect.sampleProductionFilmEffects({
        identity: current,
        effects: candidates,
        timelineFrame,
        cameraDistance,
      });
    }

    assert.deepEqual([11, 12, 23, 24, 0, 6].map((frame: number): boolean[] =>
        sample(frame).map(
          (item: IAutoMovieProductionFilmEffectSample): boolean =>
            item.sample.active,
        ),
      ), [
        [false, false],
        [false, true],
        [false, true],
        [false, false],
        [true, false],
        [false, false],
      ], "active windows follow the half-open cue frames");
    assert.deepEqual(sample(12, 3).map(
        (item: IAutoMovieProductionFilmEffectSample): IAutoMovieEffectSample =>
          item.sample,
      ), [
        AutoMovieEngineEffect.sample(haze.effect, 12 / 24, 3),
        AutoMovieEngineEffect.sample(mist.effect, 12 / 24, 3),
      ], "each sample is the engine sample at the exact frame second");
    const boundary: IAutoMovieProductionFilmEffectSample[] = sample(12, 3);
    assert.ok(boundary.length === 2 &&
        boundary.every((item: IAutoMovieProductionFilmEffectSample): boolean =>
          nclose(item.sample.time, 0.5),
        ) &&
        nclose(boundary[0]!.sample.intensity, 0) &&
        nclose(boundary[1]!.sample.intensity, 0.5), "frame twelve samples half a second with mist's authored constant intensity");
    const late: IAutoMovieProductionFilmEffectSample[] = sample(23);
    const early: IAutoMovieProductionFilmEffectSample[] = sample(12);
    assert.deepEqual([sample(23), sample(12)], [late, early], "reordered seeks reconstruct the same state");
    const copied: IAutoMovieProductionFilmEffectSample[] = sample(12);
    copied[1]!.runtime.effect.id = "mutated";
    assert.deepEqual([mist.effect.id, sample(0, undefined, [])], ["mist", []], "the returned runtime is a copy and an empty population samples empty");

    function refusal(task: () => unknown): string {
      return filmEffectRefusal(task);
    }
    assert.deepEqual([
        refusal((): IAutoMovieProductionFilmEffectSample[] =>
          sample(0, undefined, [], {
            ...identity,
            compileFingerprint: `sha256:${"C".repeat(64)}`,
          }),
        ),
        refusal((): IAutoMovieProductionFilmEffectSample[] =>
          sample(0, undefined, [], {
            ...identity,
            editFingerprint: `sha256:${"a".repeat(63)}`,
          }),
        ),
        refusal((): IAutoMovieProductionFilmEffectSample[] => sample(-1)),
        refusal((): IAutoMovieProductionFilmEffectSample[] => sample(0, -0.1)),
        refusal((): IAutoMovieProductionFilmEffectSample[] => sample(0, 0)),
      ], [
        ...Array.from({ length: 4 }, (): string => "film-effect-input-invalid"),
        "accepted",
      ], "malformed identity, frame and distance are refused as input");
    assert.deepEqual((
        [
          { ...identity, production: "other" },
          { ...identity, film: "other" },
          { ...identity, compileFingerprint: `sha256:${"1".repeat(64)}` },
          { ...identity, editFingerprint: `sha256:${"2".repeat(64)}` },
        ] satisfies IAutoMovieFilmEffectCurrentIdentity[]
      ).map(
        (current: {
          production: string;
          film: string;
          compileFingerprint: string;
          editFingerprint: string;
        }): string =>
          refusal((): IAutoMovieProductionFilmEffectSample[] =>
            sample(0, undefined, effects, current),
          ),
      ), Array.from({ length: 4 }, (): string => "film-effect-runtime-stale"), "a runtime for another identity is stale");

    const malformed: IAutoMovieCompiledFilmEffect[] = [
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        (draft as { version: number }).version = 2;
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        (draft as { owner: string }).owner = "shot";
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        (draft as { clock: string }).clock = "output-frame";
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.startFrame = -1;
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.endFrame = draft.startFrame;
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.endFrame = 2 ** 53;
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.frameRate = { numerator: 0, denominator: 1 };
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.frameRate = { numerator: 48, denominator: 2 };
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        (draft.effect as { version: number }).version = 2;
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.intensity = { from: 0.5, to: 0.25 };
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.intensity = { from: -0.5, to: -0.5 };
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.intensity = { from: 1.5, to: 1.5 };
      }),
      {
        ...mist,
        effect: { ...mist.effect, digest: `sha256:${"3".repeat(64)}` },
      },
      { ...mist, digest: `sha256:${"4".repeat(64)}` },
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.start = 0.51;
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.end = 1.01;
      }),
      resealFilmEffect(mist, (draft: IAutoMovieCompiledFilmEffect): void => {
        draft.effect.fixedStepDuration = 0.05;
      }),
      // Canonical JSON refuses this value, so it cannot be resealed; the
      // validator must still classify it under its own refusal code.
      {
        ...mist,
        effect: {
          ...mist.effect,
          recipe: { ...mist.effect.recipe, id: "\ud800" },
        },
      },
    ];
    assert.deepEqual([
        ...malformed.map((runtime: IAutoMovieCompiledFilmEffect): string =>
          refusal((): IAutoMovieProductionFilmEffectSample[] =>
            sample(12, undefined, [runtime]),
          ),
        ),
        refusal((): IAutoMovieProductionFilmEffectSample[] =>
          sample(12, undefined, [resealFilmEffect(mist, (): void => {})]),
        ),
      ], [...malformed.map((): string => "film-effect-runtime-invalid"), "accepted"], "a runtime the builder would not write is refused as invalid");
  });
});

describe("AutoMovieEngineEffect shot frame projection", (): void => {
  function segment(
    shot: string,
    sourceInFrame: number,
    sourceOutFrame: number,
    startFrame: number,
  ): IAutoMovieFilmTimelineSegment {
    return {
      shot,
      sourceInFrame,
      sourceOutFrame,
      startFrame,
      endFrame: startFrame + sourceOutFrame - sourceInFrame,
      headHandleFrames: 0,
      tailHandleFrames: 0,
      transitionIn: { kind: "cut" },
      transitionOut: { kind: "cut" },
    };
  }

  /**
   * Shot intervals and review seconds map through rational film frame boundaries.
   *
   * Scenarios:
   *
   * 1. Trim repeated shot occurrences and drop absent/empty intersections.
   * 2. Resolve four floating boundary witnesses and frame zero.
   * 3. Refuse malformed intervals/clocks and return null for invalid, absent or
   *    multiply realized seconds.
   * 4. Compare ownership and runtime samples when cue bounds fall between simulation
   *    steps.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios describe repeated shot intervals, floating boundary witnesses, missing or multiply realized source seconds and a cue boundary between simulation steps.
   * @evidence contracts/development/testing.md#behavioral-verification The test projects actual authored shot intervals and local-second queries onto film frames. It also samples the affected effect around a fractional simulation boundary and compares ownership with its own runtime state.
   * @evidence contracts/development/testing.md#independent-expectations The known rational edit clock supplies frame-zero and neighboring boundaries. Intersecting source and play intervals independently retains only the overlapping region of each occurrence, while a shot-local second with two realized plays cannot name one unique frame.
   */
  test("shot intervals and review seconds map through rational film frame boundaries", (): void => {
    const clock: IAutoMovieFilmEffectClock = {
      fps: 24,
      segments: [
        segment("s1", 0, 48, 0),
        segment("s2", 10, 30, 48),
        segment("s1", 24, 48, 68),
        segment("ghost", 0, 10, 92),
      ],
    };
    function effect(
      id: string,
      start: number,
      end: number,
      zone: string = "yard",
    ): { id: string; zone: string; start: number; end: number } {
      return {
        id,
        zone,
        start,
        end,
      };
    }
    assert.deepEqual(AutoMovieEngineEffect.projectProductionShotEffectFilmIntervals({
        timeline: clock,
        shots: [
          { id: "s1", effects: [effect("c1", 0.5, 1.25)] },
          {
            id: "s2",
            effects: [effect("c2", 0, 0.25, "gate"), effect("c3", 1, 2)],
          },
        ],
      }), [
        { cue: "c1", shot: "s1", zone: "yard", startFrame: 12, endFrame: 30 },
        { cue: "c3", shot: "s2", zone: "yard", startFrame: 62, endFrame: 68 },
        { cue: "c1", shot: "s1", zone: "yard", startFrame: 68, endFrame: 74 },
      ], "every occurrence is trimmed to its segment");

    const at25: IAutoMovieFilmEffectClock = {
      fps: 25,
      segments: [segment("w", 0, 100, 0)],
    };
    assert.deepEqual([
        AutoMovieEngineEffect.projectProductionShotEffectFilmIntervals({
          timeline: at25,
          shots: [{ id: "w", effects: [effect("witness", 0.28, 1.16)] }],
        }),
        AutoMovieEngineEffect.projectProductionShotEffectFilmIntervals({
          timeline: { fps: 24, segments: [segment("w", 0, 100, 0)] },
          shots: [
            {
              id: "w",
              effects: [
                effect("above", 1.3333333333333335, 1.5),
                effect("zero", 0, 0.125),
              ],
            },
          ],
        }),
      ], [
        [
          {
            cue: "witness",
            shot: "w",
            zone: "yard",
            startFrame: 7,
            endFrame: 29,
          },
        ],
        [
          { cue: "above", shot: "w", zone: "yard", startFrame: 33, endFrame: 36 },
          { cue: "zero", shot: "w", zone: "yard", startFrame: 0, endFrame: 3 },
        ],
      ], "float estimates are corrected onto the exact boundary");
    assert.deepEqual([
        effect("negative", -0.5, 1),
        effect("empty", 0.5, 0.5),
        effect("infinite", 0, Number.POSITIVE_INFINITY),
        effect("huge", 1e300, 2e300),
      ]
        .map(
          (item: {
            id: string;
            zone: string;
            start: number;
            end: number;
          }): string =>
            filmEffectRefusal((): IAutoMovieShotEffectFilmInterval[] =>
              AutoMovieEngineEffect.projectProductionShotEffectFilmIntervals({
                timeline: clock,
                shots: [{ id: "s1", effects: [item] }],
              }),
            ),
        )
        .concat(
          filmEffectRefusal((): IAutoMovieShotEffectFilmInterval[] =>
            AutoMovieEngineEffect.projectProductionShotEffectFilmIntervals({
              timeline: {
                ...clock,
                frameRate: { numerator: 25, denominator: 1 },
              },
              shots: [],
            }),
          ),
        ), Array.from({ length: 5 }, (): string => "film-effect-input-invalid"), "an invalid or unrepresentable interval and a contradictory clock are refused");

    function frame(
      shot: string,
      time: number,
      timeline: IAutoMovieFilmEffectClock = clock,
    ): number | null {
      return AutoMovieEngineEffect.productionFilmFrameForShotTime({
        timeline,
        shot,
        time,
      });
    }
    assert.deepEqual([
        frame("s1", 0.5),
        frame("s1", 0),
        frame("s2", 1),
        frame("w", 1.4166666666666665, {
          fps: 24,
          segments: [segment("w", 0, 100, 0)],
        }),
        frame("w", 1.16, at25),
      ], [12, 0, 62, 33, 29], "a second realized exactly once maps to its film frame");
    assert.deepEqual([
        frame("s1", 1.5),
        frame("s2", 0.1),
        frame("unknown", 0.5),
        frame("s1", -1),
        frame("s1", Number.POSITIVE_INFINITY),
        frame("s1", 1e300),
      ], [null, null, null, null, null, null], "a repeated, absent, unknown, or invalid second maps to null");
    assert.deepEqual(filmEffectRefusal((): number | null =>
        frame("s1", 0.5, {
          ...clock,
          frameRate: { numerator: 25, denominator: 1 },
        }),
      ), "film-effect-input-invalid", "a contradictory clock is refused before any second is mapped");

    const flash: IAutoMovieCompiledEffect =
      AutoMovieEngineEffect.materializeCompiledEffects({
        type: "shot",
        world: filmEffectWorld(),
        contract: shotContractFixture("w"),
        fixedStepSeconds: 0.1,
        cues: [
          {
            id: "flash",
            zone: "yard",
            start: 0.04,
            end: 0.12,
            intensity: { from: 1, to: 1 },
          },
        ],
      })[0]!;
    assert.deepEqual(AutoMovieEngineEffect.projectProductionShotEffectFilmIntervals({
        timeline: { fps: 24, segments: [segment("w", 1, 4, 0)] },
        shots: [{ id: "w", effects: [flash] }],
      }), [{ cue: "flash", shot: "w", zone: "yard", startFrame: 0, endFrame: 2 }], "a source trim places the two owned off-grid frames at the edit start");
    const samples: IAutoMovieEffectSample[] = [0, 1, 2, 3].map(
      (source: number): IAutoMovieEffectSample =>
        AutoMovieEngineEffect.sample(flash, source / 24),
    );
    assert.deepEqual(samples.map((sample: IAutoMovieEffectSample): boolean => sample.active), [false, true, true, false], "simulation rounding neither drops the first owned frame nor extends the cue");
    assert.ok(nclose(samples[1]!.time, 0.04) && samples[1]!.particles.length === 2, "the first owned frame samples the opening burst at the authored start");
  });
});

describe("AutoMovieEngineEffect geometry queries", (): void => {
  const RECIPE: IAutoMovieEffectRecipe = {
    id: "fog",
    kind: "fog",
    seed: 1,
    emission: { rate: 10, burst: 5, duration: 2 },
    particle: {
      lifetime: { min: 1, max: 3 },
      size: { min: 0.1, max: 0.2 },
      color: "#ffffff",
      opacity: { min: 0.2, max: 0.6 },
    },
    motion: { wind: { x: 0, y: 0, z: 0 }, rise: 0, turbulence: 0 },
    budget: { maxParticles: 100, lodDistance: 1_000 },
    blend: "alpha",
  };

  /** A ten-metre cube of fog centred on the origin, active from 1 s to 3 s. */
  function effect(
    id: string,
    start: number,
    end: number,
  ): IAutoMovieCompiledEffect {
    return {
      version: 1,
      id,
      zone: "haze",
      kind: "fog",
      bounds: { min: { x: -5, y: -5, z: -5 }, max: { x: 5, y: 5, z: 5 } },
      seed: 7,
      recipe: RECIPE,
      start,
      end,
      intensity: { from: 1, to: 1 },
      fixedStepDuration: 0.25,
      digest: `sha256:${"e".repeat(64)}`,
    };
  }

  const FACING_NEGATIVE_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

  /** Turned 45 degrees clockwise seen from above, so it looks toward +x and -z. */
  const TURNED_AWAY: IAutoMovieQuaternion = {
    x: 0,
    y: Math.sin(-Math.PI / 8),
    z: 0,
    w: Math.cos(Math.PI / 8),
  };

  function subject(
    id: string,
    x: number,
    y: number,
    z: number,
  ): IAutoMovieSceneNode {
    return {
      id,
      model: "prop",
      transform: {
        translation: { x, y, z },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      motion: null,
      pose: null,
    };
  }

  /** One subject inside the cube, and one just past each of its six faces. */
  const SUBJECTS: IAutoMovieSceneNode[] = [
    subject("inside", 0, 0, 0),
    subject("west", -6, 0, 0),
    subject("east", 6, 0, 0),
    subject("below", 0, -6, 0),
    subject("above", 0, 6, 0),
    subject("back", 0, 0, -6),
    subject("fore", 0, 0, 6),
  ];

  function storm(
    props: {
      effects?: IAutoMovieCompiledEffect[];
      camera?: { x: number; y: number; z: number };
      rotation?: IAutoMovieQuaternion;
      far?: number;
      cameraId?: string;
    } = {},
  ): IAutoMovieCompiledShotSource {
    return {
      eventSamples: [],
      scene: {
        id: "storm-scene",
        name: null,
        nodes: SUBJECTS,
        cameras: [
          {
            id: "cam",
            transform: {
              translation: props.camera ?? { x: 0, y: 0, z: 10 },
              rotation: props.rotation ?? FACING_NEGATIVE_Z,
              scale: { x: 1, y: 1, z: 1 },
            },
            fovY: 60,
            near: 0.1,
            far: props.far ?? 100,
            depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
          },
        ],
        lights: [],
      },
      motions: [],
      shot: {
        id: "storm",
        name: null,
        scene: "storm-scene",
        camera: props.cameraId ?? "cam",
        cameraMotion: null,
        performances: [],
        objectMotions: [],
        duration: 4,
      },
      models: [{ ...createModel(null), id: "prop" }],
      formations: [],
      instanceSets: [],
      formationMotions: [],
      formationSlotMotions: [],
      effects: props.effects ?? [effect("gust", 1, 3)],
    };
  }

  const PRODUCTION: Pick<IAutoMovieProductionDesign, "frameFormat"> = {
    frameFormat: { width: 200, height: 100, fps: 24, colorSpace: "srgb" },
  };

  function measure(
    request: Partial<Extract<IAutoMovieGeometryQuery, { query: "effect" }>>,
    shot: IAutoMovieCompiledShotSource = storm(),
    production: typeof PRODUCTION | null = PRODUCTION,
  ): Record<string, number | string | boolean> {
    const result: ReturnType<typeof AutoMovieEngineGeometryObservation.measure> =
      AutoMovieEngineGeometryObservation.measure({
        request: {
          query: "effect",
          zone: "haze",
          shot: "storm",
          time: 2,
          ...request,
        },
        design: {
          production,
          world: null,
          formations: new Map(),
          shots: new Map(),
        },
        compiled: new Map([["storm", shot]]),
        timeline: null,
      });
    if (result.kind !== "measurement")
      throw new Error("a measurement was expected");
    return result.values;
  }

  /**
   * An effect query samples its zone's compiled stream at the asked time and
   * reports density, subject-root inclusion and camera-ray intersection proxies.
   *
   * The stream's own sampler decides its particles; this query composes them.
   * Every composed value is hand arithmetic on the ten-metre cube: its volume is
   * 1,000 cubic metres, a camera ten metres out on +z looking down -Z passes
   * through ten metres of it and stands ten metres from its centre, and density
   * times that length times the peak opacity is the visibility risk.
   *
   * Scenarios:
   *
   * 1. At 2 s, inside the cue, the stream is active with the sampler's particles;
   *    density, opacity range, camera distance, crossing length, risk and the
   *    representative frame follow by hand, and of seven subjects only the one
   *    inside the cube is counted, each of the other six lying past a different
   *    face.
   * 2. Without subjects none are counted. At half a second, outside the cue, the
   *    zone's only stream is still the one measured and it is inactive.
   * 3. The crossing length stops at the camera's far plane, is zero for a camera
   *    beside the cube looking parallel to one of its faces, and zero for a
   *    camera looking away from it.
   * 4. A zone with no stream, a time between two streams of one zone, an invalid or
   *    late time, an absent shot, an absent camera, a missing production frame
   *    format, and a subject list too long or repeated each refuse.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Calls the actual effect geometry query on authored compiled cues, observing activity/count, density/opacity, camera distance/ray intersection, capped visibility-risk proxy, subject-root inclusion and named query refusals.
   * @evidence contracts/development/testing.md#independent-expectations Literal cube dimensions, six exterior roots and camera placements determine volume, crossing and inclusion arithmetic independently. Particle count deliberately comes from the same maintained sampler to test composition rather than independently certify its distribution; no pixel occlusion, rendered fog or visual acceptance is observed.
   * @evidence contracts/development/common.md#meaningful-documentation An active stream counts particles in the observed subjects, while no subjects and an out-of-cue time exercise empty cases. Crossing length clips at camera range, and missing or unsupported stream requests refuse.
   */
  test("an effect query samples its zone's compiled stream at the asked time and reports density, subject-root inclusion and camera-ray intersection proxies", (): void => {
    const reference: IAutoMovieEffectSample = AutoMovieEngineEffect.sample(
      effect("gust", 1, 3),
      2,
      10,
    );
    const inside: ReturnType<typeof measure> = measure({
      subjects: SUBJECTS.map((node: IAutoMovieSceneNode): string => node.id),
    });
    const count: number = reference.particles.length;
    assert.deepEqual(namedFacts([
        [
          "sampledParticles",
          (): boolean =>
            count > 0 && inside.particleCount === count && inside.active === true,
        ],
        [
          "sampledTime",
          (): boolean =>
            nclose(inside.sampledTime as number, 2, 0) &&
            inside.representativeFrame === 48,
        ],
        [
          "cap",
          (): boolean =>
            inside.particleCap === 100 &&
            nclose(inside.intensity as number, 1, 0),
        ],
        [
          "density",
          (): boolean => nclose(inside.density as number, count / 1_000, 1e-15),
        ],
        [
          "opacity",
          (): boolean =>
            nclose(inside.minimumOpacity as number, 0.2, 1e-15) &&
            nclose(inside.maximumOpacity as number, 0.6, 1e-15),
        ],
        [
          "cameraDistance",
          (): boolean => nclose(inside.cameraDistance as number, 10, 0),
        ],
        [
          "crossing",
          (): boolean =>
            nclose(inside.cameraIntersectionLength as number, 10, 1e-12),
        ],
        [
          "risk",
          (): boolean =>
            nclose(
              inside.visibilityRisk as number,
              Math.min(1, (count / 1_000) * 10 * 0.6),
              1e-12,
            ),
        ],
        [
          "subjects",
          (): boolean => inside.subjectCount === 7 && inside.subjectsInside === 1,
        ],
        [
          "digest",
          (): boolean => inside.effectDigest === `sha256:${"e".repeat(64)}`,
        ],
      ]), {
        sampledParticles: true,
        sampledTime: true,
        cap: true,
        density: true,
        opacity: true,
        cameraDistance: true,
        crossing: true,
        risk: true,
        subjects: true,
        digest: true,
      }, "an effect query composes the sampled stream with hand geometry");

    const early: ReturnType<typeof measure> = measure({ time: 0.5 });
    assert.deepEqual(namedFacts([
        [
          "noSubjects",
          (): boolean =>
            measure({}).subjectCount === 0 && measure({}).subjectsInside === 0,
        ],
        [
          "onlyStreamInactive",
          (): boolean =>
            early.active === false &&
            early.particleCount === 0 &&
            early.representativeFrame === 12,
        ],
        [
          "farPlane",
          (): boolean =>
            nclose(
              measure({}, storm({ far: 12 })).cameraIntersectionLength as number,
              7,
              1e-12,
            ),
        ],
        [
          "besideAndParallel",
          (): boolean =>
            nclose(
              measure({}, storm({ camera: { x: 7, y: 0, z: 10 } }))
                .cameraIntersectionLength as number,
              0,
              0,
            ),
        ],
        [
          "endpointTouchHasNoLength",
          (): boolean =>
            nclose(
              measure({}, storm({ far: 5 })).cameraIntersectionLength as number,
              0,
              0,
            ),
        ],
        [
          "lookingAway",
          (): boolean =>
            nclose(
              measure(
                {},
                storm({ camera: { x: 7, y: 0, z: 10 }, rotation: TURNED_AWAY }),
              ).cameraIntersectionLength as number,
              0,
              0,
            ),
        ],
      ]), {
        noSubjects: true,
        onlyStreamInactive: true,
        farPlane: true,
        besideAndParallel: true,
        endpointTouchHasNoLength: true,
        lookingAway: true,
      }, "an effect query measures the only stream of its zone and clips the camera ray");

    assert.deepEqual(namedFacts([
        [
          "noStream",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> => measure({ zone: "calm" }),
              'Shot "storm" has no compiled effect cue for zone "calm"',
            ),
        ],
        [
          "betweenStreams",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> =>
                measure(
                  { time: 0.5 },
                  storm({
                    effects: [effect("gust", 1, 3), effect("squall", 3.5, 4)],
                  }),
                ),
              'Shot "storm" has no unambiguous effect cue for zone "haze" at 0.5s',
            ),
        ],
        [
          "negativeTime",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> => measure({ time: -1 }),
              "Effect sample time -1 is invalid",
            ),
        ],
        [
          "lateTime",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> => measure({ time: 5 }),
              'Effect sample time 5 exceeds shot "storm" duration 4',
            ),
        ],
        [
          "absentShot",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> => measure({ shot: "calm-shot" }),
              'Shot "calm-shot" has no current compiled source',
            ),
        ],
        [
          "absentCamera",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> =>
                measure({}, storm({ cameraId: "gone" })),
              'Shot "storm" has no current compiled camera "gone"',
            ),
        ],
        [
          "noProduction",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> => measure({}, storm(), null),
              "Effect measurement requires current production frame format. Restore production design and compile.",
            ),
        ],
        [
          "tooManySubjects",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> =>
                measure({
                  subjects: Array.from(
                    { length: 257 },
                    (_: unknown, index: number): string => `subject-${index}`,
                  ),
                }),
              "at most 256 unique compiled scene-node ids",
            ),
        ],
        [
          "repeatedSubjects",
          (): boolean =>
            throwsError(
              (): ReturnType<typeof measure> =>
                measure({ subjects: ["inside", "inside"] }),
              "at most 256 unique compiled scene-node ids",
            ),
        ],
      ]), {
        noStream: true,
        betweenStreams: true,
        negativeTime: true,
        lateTime: true,
        absentShot: true,
        absentCamera: true,
        noProduction: true,
        tooManySubjects: true,
        repeatedSubjects: true,
      }, "an effect query refuses what it cannot measure");
  });
});

describe("AutoMovieEngineEffect compiled impact sprays", (): void => {
  /**
   * A three-dimensional spray keeps its declared visible opacity, lands as
   * enlarged persistent stains and rejects malformed transport.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Describes a 3D spray at early time and retained floor stains at late time, with invalid gravity and stain scale refused.
   * @evidence contracts/development/testing.md#behavioral-verification Compiles two typed solver-receipt recipes differing in stain retention, samples each at 1.2 s and 20 s, and submits two malformed transports.
   * @evidence contracts/development/testing.md#independent-expectations The fixture requires at least 0.1 m height spread, its constant opacity, and late stains at y = 0.002 scaled by 2.3. The other recipe yields an empty late sample.
   */
  test("A three-dimensional spray keeps its declared visible opacity, lands as enlarged persistent stains and rejects malformed transport", (): void => {
    const receipt: IAutoMovieContactReceipt = {
      id: "controlled-surface",
      source: "solver",
      start: 1,
      end: 1,
      a: { body: "tool", bone: "root", shape: "surface", material: "solid" },
      b: { body: "panel", bone: "root", shape: "surface", material: "coating" },
      point: { x: 0, y: 1, z: 0 },
      normal: { x: -1, y: 0, z: 0 },
      impulse: 1,
      separation: -0.01,
      compression: 0.01,
    };
    const streams: ReturnType<typeof AutoMovieEnginePhysics.compileImpactEffects> = [
      false,
      true,
    ].flatMap(
      (retainStains: boolean): ReturnType<typeof AutoMovieEnginePhysics.compileImpactEffects> => {
        const recipe: IAutoMovieEffectRecipe = {
          id: retainStains ? "settling-coating" : "evaporating-spray",
          kind: "spray",
          seed: 1,
          emission: { rate: 0, burst: 1, duration: 1 / 120 },
          particle: {
            lifetime: { min: 1, max: 1 },
            size: { min: 0.02, max: 0.03 },
            color: "#335577",
            opacity: { min: 0.8, max: 0.8, envelope: "constant" },
          },
          motion: {
            wind: { x: 0, y: 0, z: 0 },
            rise: 0,
            turbulence: 0.5,
            ballistic: {
              gravity: 9.81,
              floor: 0.002,
              retainStains,
              velocitySpread: { x: 0, y: 0.8, z: 0 },
              stainSizeMultiplier: 2.3,
            },
          },
          budget: { maxParticles: 64, lodDistance: 100 },
          blend: "alpha",
        };
        return AutoMovieEnginePhysics.compileImpactEffects({
          contacts: [receipt],
          geometricImpulses: {},
          recipe,
          end: 30,
          fixedStepDuration: 1 / 120,
          particlesPerImpulse: 40,
          speedPerImpulse: 2,
          upwardFraction: 0.5,
          maximumEffects: 1,
        });
      },
    );
    const findings: string[] = [];
    for (const stream of streams) {
      const early: IAutoMovieEffectSample = AutoMovieEngineEffect.sample(
        stream,
        1.2,
      );
      const heights: number[] = early.particles.map(
        (particle: (typeof early.particles)[number]): number =>
          particle.position.y,
      );
      if (Math.max(...heights) - Math.min(...heights) < 0.1)
        findings.push(`${stream.id}: flat spray`);
      if (
        !early.particles.every(
          (particle: (typeof early.particles)[number]): boolean =>
            particle.opacity === stream.recipe.particle.opacity.min,
        )
      )
        findings.push(
          `${stream.id}: opacity differs from declared constant envelope`,
        );
      const late: IAutoMovieEffectSample = AutoMovieEngineEffect.sample(
        stream,
        20,
      );
      if (stream.recipe.motion.ballistic!.retainStains) {
        if (
          late.particles.length !== stream.recipe.emission.burst ||
          !late.particles.every(
            (particle: (typeof late.particles)[number]): boolean =>
              particle.position.y === 0.002 &&
              particle.normal?.y === 1 &&
              particle.size >= stream.recipe.particle.size.min * 2.3 &&
              particle.size <= stream.recipe.particle.size.max * 2.3,
          )
        )
          findings.push(`${stream.id}: missing or undersized persistent stains`);
      } else if (late.particles.length !== 0)
        findings.push(`${stream.id}: airborne spray survives its lifetime`);
    }
    const source: ReturnType<typeof AutoMovieEnginePhysics.compileImpactEffects>[number] = streams[0]!;
    const invalid: ((recipe: IAutoMovieEffectRecipe) => void)[] = [
      (recipe: IAutoMovieEffectRecipe): void => {
        recipe.motion.ballistic!.gravity = -1;
      },
      (recipe: IAutoMovieEffectRecipe): void => {
        recipe.motion.ballistic!.stainSizeMultiplier = 0;
      },
    ];
    for (const [index, change] of invalid.entries()) {
      const recipe: IAutoMovieEffectRecipe = structuredClone(source.recipe);
      change(recipe);
      let refused: boolean = false;
      try {
        AutoMovieEnginePhysics.compileImpactEffects({
          contacts: [
            {
              id: "receipt",
              source: "solver",
              start: 1,
              end: 1,
              a: { body: "a", bone: "root", shape: "surface", material: "solid" },
              b: { body: "b", bone: "root", shape: "surface", material: "solid" },
              point: { x: 0, y: 1, z: 0 },
              normal: { x: 1, y: 0, z: 0 },
              impulse: 1,
              separation: 0,
              compression: 0,
            },
          ],
          geometricImpulses: {},
          recipe,
          end: 3,
          fixedStepDuration: 1 / 120,
          particlesPerImpulse: 1,
          speedPerImpulse: 1,
          upwardFraction: 1,
          maximumEffects: 1,
        });
      } catch (error: unknown) {
        // Only the transport's own refusal counts; any other error is a crash.
        refused =
          error instanceof Error &&
          error.message === "Invalid effect ballistic transport";
      }
      if (!refused) findings.push(`invalid transport ${index} not refused as invalid transport`);
    }
    assert.deepEqual(findings, [], "all measured spray, stain and refusal outcomes");
  });
});

describe("AutoMovieEngineEffect compiled particle retention", (): void => {
  /**
   * Retention cannot resurrect a particle after its declared lifetime.
   *
   * Scenarios:
   *
   * 1. A stain formed before expiry remains on later seeks.
   * 2. Landing at or after expiry produces no later stain.
   * 3. Random read order preserves the complete lifecycle.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains that stain retention begins only when the particle lands before expiry and is stable under random seeks.
   * @evidence contracts/development/testing.md#behavioral-verification Materializes one ballistic cue for each of three fixed elevations, then samples early, after expiry and out of chronological order.
   * @evidence contracts/development/testing.md#independent-expectations The independent free-fall time √(2h/9.81) puts landings before, at or after the 1 s lifetime. Only the first gives a persistent floor sample.
   */
  test("retention cannot resurrect a particle after its declared lifetime", (): void => {
    for (const height of [0.1, 9.81 / 2, 100]) {
      const recipe: IAutoMovieEffectRecipe = {
        id: "lifecycle",
        kind: "spray",
        seed: 1,
        emission: { rate: 0, burst: 1, duration: 0.1 },
        particle: {
          lifetime: { min: 1, max: 1 },
          size: { min: 0.01, max: 0.01 },
          color: "#335577",
          opacity: { min: 1, max: 1, envelope: "constant" },
        },
        motion: {
          wind: { x: 0, y: 0, z: 0 },
          rise: 0,
          turbulence: 0,
          ballistic: { gravity: 9.81, floor: 0, retainStains: true },
        },
        budget: { maxParticles: 1, lodDistance: 100 },
        blend: "alpha",
      };
      const effect: IAutoMovieCompiledEffect =
        AutoMovieEngineEffect.materializeCompiledEffects({
          type: "film",
          world: {
            effectRecipes: [recipe],
            effectZones: [
              {
                id: recipe.id,
                recipe: recipe.id,
                seed: 1,
                bounds: {
                  min: { x: 0, y: height, z: 0 },
                  max: { x: 0, y: height, z: 0 },
                },
              },
            ],
          },
          seedOwner: { production: "independent-lifecycle", film: "surface" },
          fixedStepSeconds: 1 / 120,
          cues: [
            {
              id: "lifecycle",
              zone: recipe.id,
              start: 0,
              end: 10,
              intensity: { from: 1, to: 1 },
            },
          ],
        })[0]!;
      const sample = AutoMovieEngineEffect.prepareSample(effect);
      const late: IAutoMovieEffectSample = sample(8);
      const landedLive: boolean = Math.sqrt((2 * height) / 9.81) < 1;
      assert.deepEqual(late.particles.length, landedLive ? 1 : 0, "only a live landing can retain a stain");
      if (landedLive)
        assert.ok(Math.abs(late.particles[0]!.position.y) < PhysicalTolerance.ROUNDING, "retained stain stays at its declared floor");
      assert.deepEqual(sample(0.1).particles.length, 1, "live airborne sample is present before expiry");
      if (!landedLive)
        assert.deepEqual(sample(2).particles.length, 0, "expired airborne sample remains absent");
      sample(0.5);
      assert.deepEqual(JSON.stringify(sample(8)), JSON.stringify(late), "late lifecycle is seek-order independent");
    }
  });
});
