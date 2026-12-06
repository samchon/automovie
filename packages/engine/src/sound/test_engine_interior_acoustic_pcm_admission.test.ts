import { AutoMovieEngineSound } from "@automovie/engine";
import type { IAutoMovieProductionAcousticResponse } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { createInteriorAcousticTestInputs } from "../../../../test/src/support/engine/audio/createInteriorAcousticTestInputs";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * PCM clock, shape and path-specific facts refuse their invalid boundaries
 * while the response basis remains supported.
 *
 * Scenarios:
 *
 * 1. A zero channel count, a zero sample rate and incomplete or empty frames are
 *    refused.
 * 2. Transmission outside [0, 1], absent or nonpositive T60 and absent or
 *    nonpositive direct/diffuse ratio are refused against supported room
 *    bases.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Derives actual available same/different-room bases, then invokes the real PCM applicator with independently invalid clock, frame-shape and path-specific response facts, observing named refusals.
 * @evidence contracts/development/testing.md#independent-expectations Literal malformed values and positive base status assertions determine refusal expectations independently; existing narrow fixture views are used only after those real derivations. This admission unit does not independently measure room acoustics or bound accumulated output amplitude.
 * @evidence contracts/development/common.md#meaningful-documentation Invalid clocks and PCM shape exercise input refusals. Transmission and missing or invalid tail parameters exercise acoustic response admission.
 */
export function test_engine_interior_acoustic_pcm_admission(): void {
  const {
    digest,
    profile,
    request,
  }: ReturnType<typeof createInteriorAcousticTestInputs> =
    createInteriorAcousticTestInputs();

  const same: ReturnType<
    typeof AutoMovieEngineSound.deriveInteriorAcousticResponse
  > = AutoMovieEngineSound.deriveInteriorAcousticResponse({
    sourceSpace: "room-a",
    listenerSpace: "room-a",
    inputRevision: digest,
    request: request(),
    profile,
  });

  const across: ReturnType<
    typeof AutoMovieEngineSound.deriveInteriorAcousticResponse
  > = AutoMovieEngineSound.deriveInteriorAcousticResponse({
    sourceSpace: "room-a",
    listenerSpace: "room-b",
    inputRevision: digest,
    request: request(),
    profile,
  });

  const dry: Float32Array = Float32Array.from([1, 0]);

  TestValidator.equals(
    "both arranged room-response bases are available before invalidating facts",
    [
      same.success ? "available" : same.type,
      across.success ? "available" : across.type,
    ],
    ["available", "available"],
  );

  const availableSame: Extract<
    IAutoMovieProductionAcousticResponse,
    { success: true }
  > = same as Extract<IAutoMovieProductionAcousticResponse, { success: true }>;

  const availableAcross: Extract<
    IAutoMovieProductionAcousticResponse,
    { success: true }
  > = across as Extract<
    IAutoMovieProductionAcousticResponse,
    { success: true }
  >;

  TestValidator.equals(
    "PCM application refuses invalid clocks, shapes, and path-specific facts",
    {
      zeroChannels: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 0,
            sampleRate: 100,
            response: availableSame,
          }),
        "channels must be positive",
      ),
      zeroRate: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 0,
            response: availableSame,
          }),
        "sample rate",
      ),
      incompleteFrame: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: Float32Array.from([1]),
            channels: 2,
            sampleRate: 100,
            response: availableSame,
          }),
        "complete frames",
      ),
      emptyPcm: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: new Float32Array(),
            channels: 1,
            sampleRate: 100,
            response: availableSame,
          }),
        "must not be empty",
      ),
      nullTransmission: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 100,
            response: { ...availableAcross, transmissionGain: null },
          }),
        "transmission gain",
      ),
      negativeTransmission: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 100,
            response: { ...availableAcross, transmissionGain: -1 },
          }),
        "transmission gain",
      ),
      excessTransmission: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 100,
            response: { ...availableAcross, transmissionGain: 2 },
          }),
        "transmission gain",
      ),
      nullReverberation: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 100,
            response: {
              ...availableSame,
              reverberationTimeSeconds: null,
            },
          }),
        "reverberation time",
      ),
      zeroReverberation: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 100,
            response: { ...availableSame, reverberationTimeSeconds: 0 },
          }),
        "reverberation time",
      ),
      nullRatio: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 100,
            response: { ...availableSame, directToDiffuseRatio: null },
          }),
        "direct-to-diffuse ratio",
      ),
      zeroRatio: throwsError(
        (): Float32Array =>
          AutoMovieEngineSound.applyInteriorAcousticResponse({
            samples: dry,
            channels: 1,
            sampleRate: 100,
            response: { ...availableSame, directToDiffuseRatio: 0 },
          }),
        "direct-to-diffuse ratio",
      ),
    },
    {
      zeroChannels: true,
      zeroRate: true,
      incompleteFrame: true,
      emptyPcm: true,
      nullTransmission: true,
      negativeTransmission: true,
      excessTransmission: true,
      nullReverberation: true,
      zeroReverberation: true,
      nullRatio: true,
      zeroRatio: true,
    },
  );
}
