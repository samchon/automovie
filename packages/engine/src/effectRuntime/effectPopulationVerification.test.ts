import assert from "node:assert/strict";
import { IAutoMovieCompiledFilmEffect, IAutoMovieFilmTimeline } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineEffect } from "./AutoMovieEngineEffect";
import { filmEffectRefusal } from "../internal/test/engine/filmEffectRefusal";
import { filmEffectTimeline } from "../internal/test/engine/filmEffectTimeline";
import { materializedFilmEffects } from "../internal/test/engine/materializedFilmEffects";
import { resealFilmEffect } from "../internal/test/engine/resealFilmEffect";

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
