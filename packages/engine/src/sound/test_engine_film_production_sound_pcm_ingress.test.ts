import { AutoMovieEngineSound } from "@automovie/engine";
import type {
  IAutoMovieProductionSoundPlan,
  IAutoMovieRenderedProductionSound,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createProductionSoundAssetTestInputs } from "../../../../test/src/support/engine/audio/createProductionSoundAssetTestInputs";
import { namedFacts } from "../../../../test/src/support/archetypes/namedFacts";
import { nclose } from "../../../../test/src/support/numeric/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * Only referenced decoded PCM is read; an empty generation and a
 * Float32-overflowing mix refuse instead of claiming silence.
 *
 * Scenarios:
 *
 * 1. Referenced empty supplied PCM refuses by source identity; unused entries
 *    remain outside ingress.
 * 2. The three-sample finite source includes its near-Float32-limit value in the
 *    actual mix; gain 4 overflows at independently derived sample index 0 and
 *    refuses before limiting.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify unused and referenced input buffers, a referenced empty buffer and the separate overflowing mixed sample.
 * @evidence contracts/development/testing.md#behavioral-verification The test calls the public mixer with resident decoded assets and reads entered errors by identity or sample index. It also exercises a valid plan whose unused map entry is invalid.
 * @evidence contracts/development/testing.md#independent-expectations Unused decoded entries do not contribute samples. The referenced empty buffer supplies none to the declared cue. In the overflow case multiplying 3.4e38 by gain four goes past Float32 range at sample zero before any limiter could reshape it.
 */
export function test_engine_film_production_sound_pcm_ingress(): void {
  const {
    SAMPLES_PER_FRAME,
    START_FRAME,
    plan,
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
  } = createProductionSoundAssetTestInputs({
    fps: 48_000,
    totalFrames: 4,
    startFrame: 0,
    durationFrames: 3,
  });

  // Scenarios:
  // 1. An unused asset entry leaves the referenced signal playable.
  // 2. A referenced empty buffer and a mix that overflows Float32 refuse.
  const withUnusedAsset: IAutoMovieRenderedProductionSound =
    AutoMovieEngineSound.renderProductionSound({
      plan: plan({}),
      assets: new Map([
        ["public/bed.wav", Float32Array.of(0.125)],
        ["unused.wav", new Float32Array(0)],
      ]),
    });
  TestValidator.predicate(
    "a referenced asset plays even when an unused asset is empty",
    nclose(withUnusedAsset.pcm[0]!, 0.125, 1e-12) &&
      nclose(withUnusedAsset.pcm[1]!, 0.125, 1e-12),
  );

  TestValidator.equals(
    "only referenced supplied PCM is read, and the mix stays within Float32",
    namedFacts([
      // An empty generation is neither a missing asset (which mixes the
      // stand-in) nor a finite one: a supplied buffer with nothing in it is
      // refused by identity rather than rendered as silence.
      [
        "anEmptySuppliedGenerationIsRefusedRatherThanSilenced",
        (): boolean =>
          throwsError(
            (): IAutoMovieRenderedProductionSound =>
              AutoMovieEngineSound.renderProductionSound({
                plan: plan({}),
                assets: new Map([["public/bed.wav", new Float32Array(0)]]),
              }),
            ['audio asset "public/bed.wav"', "supplied empty PCM"],
          ),
      ],
      // Finite inputs can still overflow the Float32 master: a finite
      // near-limit float at gain four lands past Float32's range at the
      // cue's first sample, and the mix refuses its own product before the
      // limiter can read a peak of Infinity as "above 0.95".
      [
        "aMixThatOverflowsTheMasterIsRefusedAtItsIndex",
        (): boolean =>
          throwsError(
            (): IAutoMovieRenderedProductionSound =>
              AutoMovieEngineSound.renderProductionSound({
                plan: plan({ gain: 4 }),
                assets: new Map([["public/bed.wav", Float32Array.of(3.4e38)]]),
              }),
            [
              "generated production mix",
              `index ${START_FRAME * SAMPLES_PER_FRAME * 2}`,
            ],
          ),
      ],
    ]),
    {
      anEmptySuppliedGenerationIsRefusedRatherThanSilenced: true,
      aMixThatOverflowsTheMasterIsRefusedAtItsIndex: true,
    },
  );
}
