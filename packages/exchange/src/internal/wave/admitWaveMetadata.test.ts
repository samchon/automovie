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
