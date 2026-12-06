import type {
  IAutoMovieCompiledFilmEffect,
  IAutoMovieEffectRecipe,
  IAutoMovieFilmEffectCurrentIdentity,
  IAutoMovieFilmTimeline,
  IAutoMovieWorldDesign,
  IAutoMovieWorldEffectZone,
} from "@automovie/interface";

import { filmEffectCue } from "../../../../tooling/test-runner/src/support/engine/filmEffectCue";
import { filmEffectIdentity } from "../../../../tooling/test-runner/src/support/engine/filmEffectIdentity";
import { filmEffectRecipe } from "../../../../tooling/test-runner/src/support/engine/filmEffectRecipe";
import { filmEffectTimeline } from "../../../../tooling/test-runner/src/support/engine/filmEffectTimeline";
import { filmEffectWorld } from "../../../../tooling/test-runner/src/support/engine/filmEffectWorld";
import { filmEffectZone } from "../../../../tooling/test-runner/src/support/engine/filmEffectZone";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineEffect, AutoMovieEngineFilmEffectRuntimeError } from "../index";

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
