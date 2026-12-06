import { AutoMovieIngestAudio } from "@automovie/ingest";
import { TestValidator } from "../../../../tooling/test-runner/src/support/TestValidator";

import { createDialogueReceiptFixture } from "../../../../tooling/test-runner/src/support/engine/createDialogueReceiptFixture";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Exact doubling uses both phases at the zero-padded edges of a WAVE source.
 *
 * Scenarios:
 *
 * 1. Equal impulses at the two source ends have equal peak amplitudes at the
 *    corresponding integral output positions.
 * 2. The response is symmetric about the source midpoint, and the final
 *    half-phase sample is the mirror of the first interior half-phase sample.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies the two source impulses, the integral and half-phase positions, and the symmetry checked at the clip boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Reads 24 kHz WAVE bytes through the public decoder and observes the 48 kHz PCM, including the last zero-padded half-phase position.
 * @evidence contracts/development/testing.md#independent-expectations The symmetric windowed sinc has unit center weight, scaled to 0.9, and equal weights at the two sides of any impulse. The impulses are farther apart than their useful tap ranges.
 */
export function test_ingest_audio_bandlimited_rate_edge_phases(): void {
  const impulse: Float32Array = new Float32Array(80);
  impulse[impulse.length - 1] = 0.5;
  impulse[0] = 0.5;
  const { pcm }: ReturnType<typeof createDialogueReceiptFixture> =
    createDialogueReceiptFixture({
      line: "edges",
      text: "edges",
      samples: impulse,
      sampleRate: 24_000,
    });
  const result: Float32Array = AutoMovieIngestAudio.decodeAsset({
    path: "edges.wav",
    bytes: pcm,
    sampleRate: 48_000,
  }).samples;
  const lastImpulse: number = 2 * (impulse.length - 1);
  TestValidator.predicate(
    "the integral positions retain the scaled center amplitude",
    result.length === 2 * impulse.length &&
      nclose(result[0]!, 0.45, 2e-8) &&
      nclose(result[lastImpulse]!, 0.45, 2e-8),
  );
  TestValidator.predicate(
    "the zero-padded edge responses mirror through both phases",
    result.subarray(0, lastImpulse + 1).every(
      (sample: number, index: number): boolean =>
        nclose(sample, result[lastImpulse - index]!, 1e-8),
    ) &&
      result[1]! > 0 &&
      result[1]! < result[0]! &&
      nclose(result[1]!, result[lastImpulse + 1]!, 1e-8),
  );
}
