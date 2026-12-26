import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieIngestAudio } from "../../index";
import { admitWaveMetadata } from "./admitWaveMetadata";

test("admits the largest stereo FLOAT rate whose average byte rate fits RIFF", (): void => {
  const max: number = Math.floor(0xffffffff / 8);
  const metadata: ReturnType<typeof admitWaveMetadata> = admitWaveMetadata(
    max,
    2,
    "wave-format-extensible",
    "float-f32le",
    48000,
  );
  assert.ok(metadata);
  assert.equal(metadata.sourceFormat.sampleRate, max);
  assert.deepEqual(metadata.sourceFormat.layout, {
    kind: "stereo",
    speakers: ["front-left", "front-right"],
    source: "channel-mask",
    mask: 3,
  });
  assert.deepEqual(metadata.processing, {
    kind: "downmix-resample",
    outputChannels: 1,
    outputSampleRate: 48000,
    matrix: [[0.5, 0.5]],
  });
  assert.equal(
    AutoMovieIngestAudio.describeWaveMetadata(
      max + 1, 2, "wave-format-extensible", "float-f32le", 48000,
    ),
    null,
  );
});

test("describes six channels by their weights or their mean and any encoding with its container", (): void => {
  const mean: ReturnType<typeof admitWaveMetadata> = admitWaveMetadata(
    48000, 6, "wave-format-extensible", "pcm-s24le", 48000, { mask: 0x3f },
  );
  assert.deepEqual(mean!.processing.matrix, [[1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6]]);
  const weights: number[] = [0.3, 0.3, 0.2, 0, 0.1, 0.1];
  const metadata: ReturnType<typeof admitWaveMetadata> = admitWaveMetadata(
    48000, 6, "wave-format-extensible", "pcm-s24le", 48000, { mask: 0x3f, matrix: [weights] },
  );
  assert.ok(metadata);
  const { layout, containerBits, subFormatGuid } = metadata.sourceFormat;
  assert.deepEqual(layout, {
    kind: "multichannel",
    speakers: ["front-left", "front-right", "front-center", "low-frequency", "back-left", "back-right"],
    source: "channel-mask",
    mask: 0x3f,
  });
  assert.equal(containerBits, 24);
  assert.equal(subFormatGuid, "00000001-0000-0010-8000-00aa00389b71");
  assert.deepEqual(metadata.processing, { kind: "downmix", outputChannels: 1, outputSampleRate: 48000, matrix: [weights] });
});

test("describes unrelated layouts through AutoMovieIngestAudio and refuses non-integer or non-finite rates", (): void => {
  const mono = AutoMovieIngestAudio.describeWaveMetadata(
    22_050,
    1,
    "wave-format-ex",
    "pcm-s16le",
    48_000,
  );
  assert.ok(mono);
  assert.equal(mono.sourceFormat.layout.kind, "mono");
  assert.equal(mono.processing.kind, "resample");

  const surround = AutoMovieIngestAudio.describeWaveMetadata(
    96_000,
    6,
    "wave-format-extensible",
    "float-f32le",
    96_000,
    { mask: 0x3f, matrix: [[0.2, 0.2, 0.2, 0, 0.2, 0.2]] },
  );
  assert.ok(surround);
  assert.equal(surround.sourceFormat.layout.kind, "multichannel");
  assert.equal(surround.processing.kind, "downmix");

  for (const badRate of [
    0,
    -48_000,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    44_100.5,
    Number.MAX_SAFE_INTEGER + 1,
  ]) {
    assert.equal(
      AutoMovieIngestAudio.describeWaveMetadata(
        badRate,
        1,
        "wave-format-ex",
        "pcm-s16le",
        48_000,
      ),
      null,
      `sourceRate=${badRate}`,
    );
    assert.equal(
      AutoMovieIngestAudio.describeWaveMetadata(
        48_000,
        1,
        "wave-format-ex",
        "pcm-s16le",
        badRate,
      ),
      null,
      `outputRate=${badRate}`,
    );
  }
});
