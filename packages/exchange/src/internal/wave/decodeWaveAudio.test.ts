import { nclose } from "@automovie/config";
import type { IAutoMovieDecodedProductionAudioAsset } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { decodeWaveAudio } from "./decodeWaveAudio";

function paths({ findings }: AutoMovieIngestAudio.IAsset): string[] {
  return (findings ?? []).map(({ path }): string => path);
}

test("scales signed PCM extrema and averages the two channels", (): void => {
  const bytes: Uint8Array = stereoWave();
  const decoded: IAutoMovieDecodedProductionAudioAsset = decodeWaveAudio({
    bytes,
    path: "pair.wav",
    sampleRate: 8000,
  });
  assert.deepEqual(
    decoded.samples,
    Float32Array.of(-0.5, -1 / 65536, 32767 / 32768),
  );
  assert.deepEqual(decoded.processing, {
    kind: "downmix",
    outputChannels: 1,
    outputSampleRate: 8000,
    matrix: [[0.5, 0.5]],
  });
  assert.equal(decoded.sourceFrames, 3);
  assert.equal(decoded.durationSeconds, 3 / 8000);
  bytes.fill(0);
  assert.equal(decoded.samples[0], -0.5);
});

test("downmixes aligned stereo frames before changing the sample clock", (): void => {
  const bytes: Uint8Array = stereoWave();
  const view: DataView = new DataView(bytes.buffer);
  // Opposite channels cancel on both sides of a right-only half-scale pulse.
  for (const frame of [0, 2]) {
    view.setInt16(44 + 4 * frame, 16_384, true);
    view.setInt16(46 + 4 * frame, -16_384, true);
  }
  view.setInt16(48, 0, true);
  view.setInt16(50, 16_384, true);
  const decoded: IAutoMovieDecodedProductionAudioAsset = decodeWaveAudio({
    bytes,
    path: "pair.wav",
    sampleRate: 16_000,
  });
  assert.equal(decoded.processing.kind, "downmix-resample");
  assert.equal(decoded.sourceFrames, 3);
  assert.ok(nclose(decoded.durationSeconds, 3 / 8_000, Number.EPSILON));
  assert.equal(decoded.samples.length, 6);
  // Averaging halves the pulse, then the sinc contributes its 0.9 peak.
  // Half a Float32 step at 0.225 is 2^-27.
  assert.ok(nclose(decoded.samples[2]!, 0.225, 2 ** -27));
  assert.ok(nclose(decoded.samples[1]!, decoded.samples[3]!, 2 ** -27));
});

test("reads by the format where RIFF and per-frame extents contradict it", (): void => {
  const bytes: Uint8Array = stereoWave();
  const whole: Float32Array = decodeWaveAudio({ bytes, path: "pair.wav", sampleRate: 8000 }).samples;
  const view: DataView = new DataView(bytes.buffer);
  view.setUint32(4, bytes.length - 7, true);
  view.setUint16(32, 2, true);
  const decoded: AutoMovieIngestAudio.IAsset = decodeWaveAudio({ bytes, path: "pair.wav", sampleRate: 8000 });
  assert.deepEqual(decoded.samples, whole);
  assert.deepEqual(paths(decoded), ["riff-size", "block-align"]);
});

test("reads the whole frames of a file that ends early", (): void => {
  // Eleven of the twelve bytes are there, which are two frames of four.
  const bytes: Uint8Array = stereoWave().slice(0, 55);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint32(4, bytes.length - 8, true);
  const decoded: AutoMovieIngestAudio.IAsset = decodeWaveAudio({ bytes, path: "pair.wav", sampleRate: 8000 });
  assert.deepEqual(decoded.samples, Float32Array.of(-0.5, -1 / 65536));
  assert.deepEqual(paths(decoded), ["chunk-extent", "data-frame"]);
  assert.match(decoded.findings![0]!.reason, /"data" chunk declares 12 bytes, but the file ends 11 bytes after/u);
});

test("mixes three channels by the caller's weights or tells that it took their mean", (): void => {
  const bytes: Uint8Array = stereoWave();
  const view: DataView = new DataView(bytes.buffer);
  view.setUint16(22, 3, true);
  view.setUint32(28, 48000, true);
  view.setUint16(32, 6, true);
  const mean: AutoMovieIngestAudio.IAsset = decodeWaveAudio({ bytes, path: "three.wav", sampleRate: 8000 });
  assert.deepEqual(mean.samples, Float32Array.of(-2 / 3, 32767 / 32768));
  assert.deepEqual(mean.processing.matrix, [[1 / 3, 1 / 3, 1 / 3]]);
  assert.deepEqual(paths(mean), ["matrix"]);
  const decoded: AutoMovieIngestAudio.IAsset = decodeWaveAudio({
    bytes, path: "three.wav", sampleRate: 8000, matrix: [[0, 0.5, 1]],
  });
  assert.deepEqual(decoded.samples, Float32Array.of(-1, (1.5 * 32767) / 32768));
  assert.deepEqual(decoded.sourceFormat.layout, {
    kind: "multichannel", speakers: [null, null, null], source: "undeclared", mask: null,
  });
  assert.deepEqual(paths(decoded), []);
});

test("reads samples of 24 bits", (): void => {
  const bytes: Uint8Array = stereoWave();
  const view: DataView = new DataView(bytes.buffer);
  view.setUint16(22, 1, true);
  view.setUint32(28, 24000, true);
  view.setUint16(32, 3, true);
  view.setUint16(34, 24, true);
  bytes.set([0, 0, 0x80, 0, 0, 0x40, 1, 0, 0, 0xff, 0xff, 0x7f], 44);
  const decoded: IAutoMovieDecodedProductionAudioAsset = decodeWaveAudio({ bytes, path: "deep.wav", sampleRate: 8000 });
  assert.equal(decoded.sourceFormat.encoding, "pcm-s24le");
  assert.deepEqual(decoded.samples, Float32Array.of(-1, 0.5, 2 ** -23, 1 - 2 ** -23));
});

function stereoWave(): Uint8Array {
  const samples: readonly number[] = [-32768, 0, -32768, 32767, 32767, 32767];
  const bytes: Uint8Array = new Uint8Array(44 + samples.length * 2);
  const encoder: TextEncoder = new TextEncoder();
  bytes.set(encoder.encode("RIFF"), 0);
  bytes.set(encoder.encode("WAVEfmt "), 8);
  bytes.set(encoder.encode("data"), 36);
  const view: DataView = new DataView(bytes.buffer);
  view.setUint32(4, bytes.length - 8, true);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, 8000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  view.setUint32(40, samples.length * 2, true);
  for (let index: number = 0; index < samples.length; ++index)
    view.setInt16(44 + index * 2, samples[index]!, true);
  return bytes;
}
