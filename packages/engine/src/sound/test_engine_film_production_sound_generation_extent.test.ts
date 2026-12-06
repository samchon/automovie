import { AutoMovieEngineSound } from "@automovie/engine";
import type { IAutoMovieProductionSoundPlan } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createProductionSoundAssetTestInputs } from "../../../../test/src/support/engine/audio/createProductionSoundAssetTestInputs";
import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * A shorter decoded generation preserves the last reached sample within 1e-6
 * and leaves its adjacent unreached final tick exactly silent.
 *
 * Scenarios:
 *
 * 1. A decoded generation ending one sample before its declared span preserves the
 *    last reached sample within 1e-6.
 * 2. Only the single unreached native tick becomes silent.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios distinguish the last supplied sample from the single unreached output tick and name the admitted numeric tolerance.
 * @evidence contracts/development/testing.md#behavioral-verification The test renders an unchanged plan with a decoded ramp cut one sample short. It reads the two neighboring native ticks in the mixer output.
 * @evidence contracts/development/testing.md#independent-expectations The next-to-last output tick still reads its same-rate input multiplied by the cue gain within 1e-6. The adjacent final tick exceeds the resident generation and must be exactly zero.
 */
export function test_engine_film_production_sound_generation_extent(): void {
  const {
    SAMPLES_PER_FRAME,
    DURATION_FRAMES,
    plan,
    ramp,
    at,
  }: {
    FPS: number;
    SAMPLE_RATE: number;
    SAMPLES_PER_FRAME: number;
    START_FRAME: number;
    DURATION_FRAMES: number;
    TOTAL_FRAMES: number;
    plan: (props: {
      sourceDurationFrames?: number;
      sourceOffsetFrame?: number;
      startFrame?: number;
      durationFrames?: number;
      gain?: number;
    }) => IAutoMovieProductionSoundPlan;
    ntscPlan: (props: {
      sourceDurationFrames: number;
      sourceOffsetFrame: number;
      startFrame: number;
    }) => IAutoMovieProductionSoundPlan;
    ramp: (length: number) => Float32Array;
    at: (pcm: Float32Array, offset: number) => number;
    sample: (pcm: Float32Array, index: number) => number;
  } = createProductionSoundAssetTestInputs();

  const length: number = DURATION_FRAMES * SAMPLES_PER_FRAME;

  const source: Float32Array<ArrayBufferLike> = ramp(length);

  const gain: number = 0.5;

  const shortGeneration: Float32Array<ArrayBufferLike> =
    AutoMovieEngineSound.renderProductionSound({
      plan: plan({ gain }),
      assets: new Map([["public/bed.wav", source.subarray(0, length - 1)]]),
    }).pcm;

  TestValidator.predicate(
    "the last reached sample stays within 1e-6 and the next tick is silent",
    nclose(at(shortGeneration, length - 2), source[length - 2]! * gain, 1e-6) &&
      nclose(at(shortGeneration, length - 1), 0, 0),
  );
}
