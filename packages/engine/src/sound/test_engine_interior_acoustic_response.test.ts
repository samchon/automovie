import { AutoMovieEngineSound } from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { createInteriorAcousticTestInputs } from "../../../../test/src/support/engine/audio/createInteriorAcousticTestInputs";
import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * Room identities select shared Sabine results, outdoor copying, adopted
 * outcomes and unresolved gaps.
 *
 * Scenarios:
 *
 * 1. Same and different rooms consume the Sabine basis: T60 is0.322 s and20 dB
 *    transmission has gain 0.1.
 * 2. Outdoor, unresolved and adopted paths retain distinct outcomes; zero
 *    absorption remains unsupported.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls real room-response derivation for same/different/outdoor/unresolved/adopted and zero-absorption inputs, observing path/status distinctions, expected Sabine T60/transmission gain and a positive direct/diffuse ratio.
 * @evidence contracts/development/testing.md#independent-expectations V=100, area=100 and alpha=.5 independently imply T60=.322 seconds; 20 dB partition loss implies amplitude .1. The fixture declares revision metadata without proving a physical geometry digest, and positive ratio is only a sign witness rather than its exact acoustic value.
 * @evidence contracts/development/common.md#meaningful-documentation Same-room and different-room responses use the hand Sabine basis. Outdoor, unresolved and adopted records have distinct results, including the tested zero absorption case.
 */
export function test_engine_interior_acoustic_response(): void {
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

  TestValidator.equals(
    "same-room and cross-room paths consume the shared Sabine analysis",
    {
      sameStatus: same.success ? "available" : same.type,
      samePath: same.success ? same.path : null,
      reverberation: same.success
        ? nclose(same.reverberationTimeSeconds!, 0.322)
        : false,
      ratio: same.success && same.directToDiffuseRatio! > 0,
      acrossStatus: across.success ? "available" : across.type,
      acrossPath: across.success ? across.path : null,
      transmission: across.success
        ? nclose(across.transmissionGain!, 0.1)
        : false,
    },
    {
      sameStatus: "available",
      samePath: "same-room",
      reverberation: true,
      ratio: true,
      acrossStatus: "available",
      acrossPath: "different-room",
      transmission: true,
    },
  );

  const outdoor: ReturnType<
    typeof AutoMovieEngineSound.deriveInteriorAcousticResponse
  > = AutoMovieEngineSound.deriveInteriorAcousticResponse({
    sourceSpace: null,
    listenerSpace: null,
    inputRevision: digest,
    request: null,
    profile,
  });

  const unresolved: ReturnType<
    typeof AutoMovieEngineSound.deriveInteriorAcousticResponse
  > = AutoMovieEngineSound.deriveInteriorAcousticResponse({
    sourceSpace: "room-a",
    listenerSpace: null,
    inputRevision: digest,
    request: null,
    profile,
  });

  const adopted: ReturnType<
    typeof AutoMovieEngineSound.deriveInteriorAcousticResponse
  > = AutoMovieEngineSound.deriveInteriorAcousticResponse({
    sourceSpace: "room-a",
    listenerSpace: "room-b",
    inputRevision: digest,
    request: null,
    profile: {
      kind: "adopted-response",
      id: "external-ir",
      asset: "assets/ir.wav",
      digest,
      sampleRate: 48_000,
      roomMappings: [
        { source: "room-a", listener: "room-b", response: "a-to-b" },
      ],
    },
  });

  TestValidator.equals(
    "outdoor, unresolved, and adopted-byte paths stay distinct",
    {
      outdoor: outdoor.success ? outdoor.path : null,
      unresolved:
        !unresolved.success && unresolved.type === "unsupported"
          ? unresolved.path
          : "wrong",
      adopted: adopted.success ? "available" : adopted.type,
    },
    { outdoor: "outdoor", unresolved: null, adopted: "not-run" },
  );

  const gap: ReturnType<
    typeof AutoMovieEngineSound.deriveInteriorAcousticResponse
  > = AutoMovieEngineSound.deriveInteriorAcousticResponse({
    sourceSpace: "room-a",
    listenerSpace: "room-a",
    inputRevision: digest,
    request: request(0),
    profile,
  });

  TestValidator.equals(
    "a room without a bounded diffuse result remains unsupported",
    gap.success ? "available" : gap.type,
    "unsupported",
  );
}
