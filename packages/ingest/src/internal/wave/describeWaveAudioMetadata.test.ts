import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeWaveAudioMetadata } from "./describeWaveAudioMetadata";

describe("WAVE metadata plans", (): void => {
  test("keeps mono PCM at the same rate with a centre speaker and unity gain", (): void => {
    assert.deepEqual(describeWaveAudioMetadata(44100, 1, "wave-format-ex", "pcm-s16le", 44100), {
      sourceFormat: {
        kind: "wave",
        header: "wave-format-ex",
        encoding: "pcm-s16le",
        containerBits: 16,
        validBits: 16,
        channels: 1,
        sampleRate: 44100,
        layout: { kind: "mono", speakers: ["front-center"], source: "legacy-default", mask: null },
        subFormatGuid: null,
      },
      processing: { kind: "copy", outputChannels: 1, outputSampleRate: 44100, matrix: [[1]] },
    });
  });

  test("keeps declared FLOAT and changes the sampling clock without downmixing", (): void => {
    const metadata = describeWaveAudioMetadata(44100, 1, "wave-format-extensible", "float-f32le", 48000);
    assert.deepEqual(metadata.sourceFormat.layout, {
      kind: "mono", speakers: ["front-center"], source: "channel-mask", mask: 4,
    });
    assert.equal(metadata.sourceFormat.subFormatGuid, "00000003-0000-0010-8000-00aa00389b71");
    assert.equal(metadata.sourceFormat.validBits, 32);
    assert.deepEqual(metadata.processing, {
      kind: "resample", outputChannels: 1, outputSampleRate: 48000, matrix: [[1]],
    });
  });

  test("mixes stereo channels at the original rate with half gain each", (): void => {
    const metadata = describeWaveAudioMetadata(48000, 2, "wave-format-extensible", "pcm-s16le", 48000);
    assert.deepEqual(metadata.sourceFormat.layout, {
      kind: "stereo", speakers: ["front-left", "front-right"], source: "channel-mask", mask: 3,
    });
    assert.equal(metadata.sourceFormat.subFormatGuid, "00000001-0000-0010-8000-00aa00389b71");
    assert.equal(metadata.sourceFormat.validBits, 16);
    assert.deepEqual(metadata.processing, {
      kind: "downmix", outputChannels: 1, outputSampleRate: 48000, matrix: [[0.5, 0.5]],
    });
  });
});
