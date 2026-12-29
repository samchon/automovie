import { AutoMovieFilmSound } from "@automovie/film";
import type { IAutoMovieProductionSoundPlan } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, test } from "vitest";

import { createDialogueReceiptFixture } from "../internal/test/engine/createDialogueReceiptFixture";
import { AutoMovieIngestAudio } from "./AutoMovieIngestAudio";

/** Decode a mono Float32 WAVE line generated at 24 kHz onto the 48 kHz mix clock. */
function decode(samples: Float32Array): Float32Array {
  return AutoMovieIngestAudio.decodeAsset({
    path: "line.wav",
    bytes: createDialogueReceiptFixture({
      line: "line",
      text: "line",
      samples,
      sampleRate: 24_000,
    }).pcm,
    sampleRate: 48_000,
  }).samples;
}

/** A 24 fps, 48 kHz stereo film holding only the dialogue line from frame 0 to `endFrame`. */
function plan(endFrame: number): IAutoMovieProductionSoundPlan {
  return {
    version: 1,
    inputFingerprint: "ingest_audio_decoded_dialogue",
    fps: 24,
    totalFrames: 72,
    sampleRate: 48_000,
    channels: 2,
    events: [],
    cues: [],
    dialogue: [
      { id: "line", text: "line", language: "en", startFrame: 0, endFrame },
    ],
  };
}

describe("AutoMovieIngestAudio.decodeAsset", (): void => {
  test("keeps a 24 kHz line's length and pitch on the 48 kHz clock the mixer places it on", (): void => {
    // Two seconds at 24 kHz are 96 000 samples at 48 kHz, which end on frame 48 at 2000 samples a frame.
    const worked: Float32Array = decode(
      Float32Array.from(
        { length: 48_000 },
        (_: unknown, index: number): number =>
          0.2 *
          Math.sin((2 * Math.PI * 300 * index) / 24_000) *
          (1 - index / 96_000),
      ),
    );
    assert.equal(worked.length, 96_000);

    // A 440 Hz tone crosses zero 880 times a second; the window edges may add or drop one crossing each.
    const sine: Float32Array = decode(
      Float32Array.from(
        { length: 24_000 },
        (_: unknown, index: number): number =>
          0.2 * Math.sin((2 * Math.PI * 440 * (index + 0.5)) / 24_000),
      ),
    );
    assert.equal(sine.length, 48_000);
    const mix: ReturnType<typeof AutoMovieFilmSound.renderProductionSound> = AutoMovieFilmSound.renderProductionSound({
      plan: plan(Math.ceil(sine.length / 2000)),
      dialogue: new Map([["line", sine]]),
    });
    assert.ok(mix.success, JSON.stringify(mix));
    const pitched: Float32Array = mix.value.pcm;
    let crossings: number = 0;
    for (let index: number = 1; index < 48_000; ++index)
      if (
        Math.sign(pitched[index * 2]!) !==
          Math.sign(pitched[(index - 1) * 2]!) &&
        pitched[index * 2] !== 0
      )
        ++crossings;
    assert.ok(Math.abs(crossings - 880) <= 2, `${crossings} crossings`);
  });

  test("admits unrelated receipts and recordings through public admitReceipt and admitRecording", (): void => {
    // Public admitReceipt on a 16 kHz mono line resampled to 48 kHz (3x length).
    const speech16k: Float32Array = Float32Array.of(0.1, -0.25, 0.5, -0.125, 0.25, 0);
    const fixture = createDialogueReceiptFixture({
      line: "cue_1",
      text: "Check one.",
      samples: speech16k,
      sampleRate: 16_000,
    });
    const ok: AutoMovieIngestAudio.IAdmission = AutoMovieIngestAudio.admitReceipt({
      line: { id: "cue_1", text: "Check one." },
      pcmPath: "lines/cue_1.wav",
      pcm: fixture.pcm,
      receiptPath: "lines/cue_1.json",
      receipt: fixture.receiptBytes,
      sampleRate: 48_000,
    });
    assert.equal(ok.findings, undefined);
    assert.equal(ok.audio.sourceSampleRate, 16_000);
    assert.equal(ok.audio.processing.kind, "resample");
    assert.equal(ok.audio.samples.length, 18);
    assert.equal(ok.receipt.sourceSamples, 6);

    // Preserved sound + measured receipt with ordered findings on mismatched line, digest and invalid rate.
    const preserved: AutoMovieIngestAudio.IAdmission =
      AutoMovieIngestAudio.admitReceipt({
        line: { id: "other_cue", text: "Check one." },
        pcmPath: "lines/cue_1.wav",
        pcm: fixture.pcm,
        receiptPath: "lines/cue_1.json",
        receipt: new TextEncoder().encode("{broken"),
        sampleRate: 0,
      });
    assert.deepEqual(
      (preserved.findings ?? []).map(({ path }): string => path),
      ["sampleRate", "json"],
    );
    assert.equal(preserved.audio.samples.length, 6);
    assert.equal(preserved.receipt.sourceSamples, 6);

    // Refusal on malformed WAVE bytes before reading payload.
    assert.throws(() =>
      AutoMovieIngestAudio.admitReceipt({
        line: { id: "cue_1", text: "Check one." },
        pcmPath: "bad.wav",
        pcm: new Uint8Array(16),
        receiptPath: "bad.json",
        receipt: fixture.receiptBytes,
        sampleRate: 48_000,
      }),
    );

    // Public admitRecording on an unrelated stereo 16-bit 44.1 kHz WAVE file.
    const frames: number = 4;
    const stereoPcm: Uint8Array = new Uint8Array(44 + frames * 4);
    const v: DataView = new DataView(stereoPcm.buffer);
    stereoPcm.set(new TextEncoder().encode("RIFF"), 0);
    v.setUint32(4, stereoPcm.length - 8, true);
    stereoPcm.set(new TextEncoder().encode("WAVEfmt "), 8);
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); // PCM
    v.setUint16(22, 2, true); // stereo
    v.setUint32(24, 44_100, true);
    v.setUint32(28, 44_100 * 4, true);
    v.setUint16(32, 4, true);
    v.setUint16(34, 16, true);
    stereoPcm.set(new TextEncoder().encode("data"), 36);
    v.setUint32(40, frames * 4, true);
    for (let f: number = 0; f < frames; ++f) {
      v.setInt16(44 + f * 4, 16_384, true);
      v.setInt16(44 + f * 4 + 2, -16_384, true);
    }
    const digest: string =
      "sha256:" + createHash("sha256").update(stereoPcm).digest("hex");
    const rec: AutoMovieIngestAudio.IRecording =
      AutoMovieIngestAudio.admitRecording({
        line: { id: "stereo_line", text: "Stereo test." },
        soundPath: "lines/stereo.wav",
        sound: stereoPcm,
        receiptPath: "lines/stereo.json",
        receipt: new TextEncoder().encode(
          JSON.stringify({
            line: "stereo_line",
            text: "Stereo test.",
            sourceSampleRate: 44_100,
            sourceSamples: frames,
            soundDigest: digest,
          }),
        ),
      });
    assert.equal(rec.findings, undefined);
    assert.equal(rec.sound.channels.length, 2);
    assert.equal(rec.sound.sampleRate, 44_100);
    assert.deepEqual(rec.sound.channels[0], Float32Array.of(0.5, 0.5, 0.5, 0.5));
    assert.deepEqual(
      rec.sound.channels[1],
      Float32Array.of(-0.5, -0.5, -0.5, -0.5),
    );
  });

  test("skips resampling at equal rates and preserves exact impulse parity across N=256 and 2N=512", (): void => {
    const impulseIndex: number = 64;
    for (const size of [256, 512]) {
      const samples: Float32Array = new Float32Array(size);
      samples[1] = -0;
      samples[impulseIndex] = 1;
      const fixture = createDialogueReceiptFixture({
        line: "rate_line",
        text: "Rate check.",
        samples,
        sampleRate: 24_000,
      });

      // Equal rate (24 kHz -> 24 kHz): 1 header read, native buffer reused without copy, exact 1.0 peak and -0.
      let headers: number = 0;
      const trackedPcm: Uint8Array = new Proxy(fixture.pcm, {
        get(target: Uint8Array, prop: string | symbol): unknown {
          if (prop === "0") ++headers;
          const value: unknown = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      const preparedEqual: AutoMovieIngestAudio.IPreparedAudio =
        AutoMovieIngestAudio.prepareAudio({
          path: "rate.wav",
          bytes: trackedPcm,
          sampleRate: 24_000,
        });
      assert.equal(headers, 1);
      assert.equal(preparedEqual.audio, preparedEqual.native);
      assert.equal(preparedEqual.audio.samples, preparedEqual.native.samples);
      assert.equal(preparedEqual.audio.processing.kind, "copy");
      assert.equal(preparedEqual.audio.samples.length, size);
      assert.equal(preparedEqual.audio.samples[impulseIndex], 1);
      assert.ok(Object.is(preparedEqual.audio.samples[1], -0));

      const equal: AutoMovieIngestAudio.IAdmission =
        AutoMovieIngestAudio.admitReceipt({
          line: { id: "rate_line", text: "Rate check." },
          pcmPath: "rate.wav",
          pcm: fixture.pcm,
          receiptPath: "rate.json",
          receipt: fixture.receiptBytes,
          sampleRate: 24_000,
        });
      assert.equal(equal.findings, undefined);
      assert.equal(equal.audio.processing.kind, "copy");
      assert.equal(equal.audio.samples[impulseIndex], 1);
      assert.ok(Object.is(equal.audio.samples[1], -0));

      // Mismatched rate (24 kHz -> 48 kHz): resamples to 2*N with symmetric 0.9 impulse peak.
      const mismatched: AutoMovieIngestAudio.IAdmission =
        AutoMovieIngestAudio.admitReceipt({
          line: { id: "rate_line", text: "Rate check." },
          pcmPath: "rate.wav",
          pcm: fixture.pcm,
          receiptPath: "rate.json",
          receipt: fixture.receiptBytes,
          sampleRate: 48_000,
        });
      assert.equal(mismatched.findings, undefined);
      assert.equal(mismatched.audio.processing.kind, "resample");
      assert.equal(mismatched.audio.samples.length, size * 2);
      assert.equal(mismatched.audio.samples[impulseIndex * 2], Math.fround(0.9));
      assert.equal(
        mismatched.audio.samples[impulseIndex * 2 - 1],
        mismatched.audio.samples[impulseIndex * 2 + 1],
      );

      // Malformed JSON receipt preserves equal-rate copy vs mismatched resample behavior.
      const brokenReceipt: Uint8Array = new TextEncoder().encode("{broken");
      const brokenEqual: AutoMovieIngestAudio.IAdmission =
        AutoMovieIngestAudio.admitReceipt({
          line: { id: "rate_line", text: "Rate check." },
          pcmPath: "rate.wav",
          pcm: fixture.pcm,
          receiptPath: "rate.json",
          receipt: brokenReceipt,
          sampleRate: 24_000,
        });
      const brokenMismatch: AutoMovieIngestAudio.IAdmission =
        AutoMovieIngestAudio.admitReceipt({
          line: { id: "rate_line", text: "Rate check." },
          pcmPath: "rate.wav",
          pcm: fixture.pcm,
          receiptPath: "rate.json",
          receipt: brokenReceipt,
          sampleRate: 48_000,
        });
      assert.equal(brokenEqual.audio.processing.kind, "copy");
      assert.equal(brokenEqual.audio.samples[impulseIndex], 1);
      assert.equal(brokenMismatch.audio.processing.kind, "resample");
      assert.equal(brokenMismatch.audio.samples.length, size * 2);
      assert.deepEqual(
        (brokenEqual.findings ?? []).map(({ path }): string => path),
        ["json"],
      );
      assert.deepEqual(
        (brokenMismatch.findings ?? []).map(({ path }): string => path),
        ["json"],
      );

      // Shared prepareAudio + admitPreparedReceipt reuses prepared samples with zero sample reads.
      const sharedPrepared: AutoMovieIngestAudio.IPreparedAudio =
        AutoMovieIngestAudio.prepareAudio({
          path: "rate.wav",
          bytes: fixture.pcm,
          sampleRate: 48_000,
        });
      let reusedSampleReads: number = 0;
      const watchedPrepared: AutoMovieIngestAudio.IPreparedAudio = {
        ...sharedPrepared,
        audio: {
          ...sharedPrepared.audio,
          samples: new Proxy(sharedPrepared.audio.samples, {
            get(target: Float32Array, prop: string | symbol): unknown {
              if (typeof prop === "string" && /^\d+$/u.test(prop))
                ++reusedSampleReads;
              const value: unknown = Reflect.get(target, prop, target);
              return typeof value === "function" ? value.bind(target) : value;
            },
          }),
        },
      };
      const reused: AutoMovieIngestAudio.IAdmission =
        AutoMovieIngestAudio.admitPreparedReceipt({
          line: { id: "rate_line", text: "Rate check." },
          prepared: watchedPrepared,
          receipt: fixture.receiptBytes,
        });
      assert.equal(reusedSampleReads, 0);
      assert.equal(reused.audio.samples.length, size * 2);

      // Direct public AutoMovieIngestAudio.prepareReceiptJson control:
      // parse once, keep borrowed bytes untouched, reuse across consumers, and refuse malformed JSON.
      const beforeReceipt: Uint8Array = fixture.receiptBytes.slice();
      const parsedReceipt = AutoMovieIngestAudio.prepareReceiptJson(
        fixture.receiptBytes,
      );
      assert.deepEqual(fixture.receiptBytes, beforeReceipt);
      assert.ok(parsedReceipt.record !== null);
      assert.equal(parsedReceipt.findings.length, 0);

      const firstFromParsed: AutoMovieIngestAudio.IAdmission =
        AutoMovieIngestAudio.admitPreparedReceipt({
          line: { id: "rate_line", text: "Rate check." },
          prepared: sharedPrepared,
          parsedReceipt,
        });
      const secondFromParsed: AutoMovieIngestAudio.IAdmission =
        AutoMovieIngestAudio.admitPreparedReceipt({
          line: { id: "rate_line", text: "Rate check." },
          prepared: sharedPrepared,
          parsedReceipt,
        });
      assert.equal(firstFromParsed.findings, undefined);
      assert.equal(secondFromParsed.findings, undefined);
      assert.equal(firstFromParsed.audio.samples.length, size * 2);

      const malformedParsed = AutoMovieIngestAudio.prepareReceiptJson(brokenReceipt);
      assert.equal(malformedParsed.record, null);
      assert.deepEqual(
        malformedParsed.findings.map(({ path }): string => path),
        ["json"],
      );
      const nonObjectParsed = AutoMovieIngestAudio.prepareReceiptJson(
        new TextEncoder().encode("[1, 2, 3]"),
      );
      assert.equal(nonObjectParsed.record, null);
      assert.equal(nonObjectParsed.findings.length, 1);
    }
  });
});
