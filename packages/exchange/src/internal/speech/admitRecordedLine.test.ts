import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";

import { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";

const SOUND: Uint8Array = createDialogueReceiptFixture({
  line: "hello",
  text: "Hello world.",
  samples: Float32Array.of(0, 0.5, -0.5, 0.25),
  sampleRate: 24_000,
}).pcm;

const RECORD = {
  line: "hello",
  text: "Hello world.",
  sourceSampleRate: 24_000,
  sourceSamples: 4,
  soundDigest: "sha256:" + createHash("sha256").update(SOUND).digest("hex"),
  origin: { kind: "recording", data: { microphone: "boom" } },
};

function admit(change: object = {}): AutoMovieIngestAudio.IRecording {
  return AutoMovieIngestAudio.admitRecording({
    line: { id: "hello", text: "Hello world." },
    soundPath: "lines/hello.wav",
    sound: SOUND,
    receiptPath: "lines/hello.json",
    receipt: new TextEncoder().encode(JSON.stringify({ ...RECORD, ...change })),
  });
}

test("admits a line that an actor spoke and carries its origin unread", (): void => {
  const { origin, receipt, sound, phonemeChunks }: AutoMovieIngestAudio.IRecording = admit();
  assert.deepEqual(origin, RECORD.origin);
  assert.deepEqual(receipt, RECORD);
  assert.equal(phonemeChunks, null);
  assert.deepEqual(sound.channels, [Float32Array.of(0, 0.5, -0.5, 0.25)]);
  assert.equal(admit({ origin: undefined }).origin, null);
});

test("tells a record of another line, sound or length and returns the sound", (): void => {
  const cases: readonly [string, object][] = [
    ["line", { line: "goodbye" }],
    ["text", { text: "Hello" }],
    ["soundDigest", { soundDigest: "sha256:" + "0".repeat(64) }],
    ["sourceSampleRate", { sourceSampleRate: 48_000 }],
    ["sourceSamples", { sourceSamples: 3 }],
    ["origin", { origin: "tape" }],
    ["phonemeChunks[0]", { phonemeChunks: [null] }],
    ["phonemeChunks", { phonemeChunks: "h" }],
  ];
  for (const [field, change] of cases) {
    const { receipt, sound, findings, phonemeChunks, origin }: AutoMovieIngestAudio.IRecording = admit(change);
    assert.deepEqual(findings!.map(({ path }): string => path), [field]);
    assert.deepEqual(sound.channels, [Float32Array.of(0, 0.5, -0.5, 0.25)]);
    assert.deepEqual(
      [receipt.sourceSampleRate, receipt.sourceSamples, receipt.soundDigest],
      [RECORD.sourceSampleRate, RECORD.sourceSamples, RECORD.soundDigest],
    );
    assert.equal(phonemeChunks?.length ?? 0, 0);
    assert.deepEqual(origin, field === "origin" ? null : RECORD.origin);
  }
  assert.equal(admit().findings, undefined);
});

test("cuts phonemes to the free part of the sound", (): void => {
  const { phonemeChunks, findings }: AutoMovieIngestAudio.IRecording = admit({
    phonemeChunks: [
      { phonemes: "h", startSample: 0, endSample: 2 },
      { phonemes: "e", startSample: 1, endSample: 3 },
      { phonemes: "l", startSample: 2, endSample: 3 },
      { phonemes: "o", startSample: 3, endSample: 9 },
    ],
  });
  assert.deepEqual(phonemeChunks, [
    { phonemes: "h", startSample: 0, endSample: 2 },
    { phonemes: "e", startSample: 2, endSample: 3 },
    { phonemes: "o", startSample: 3, endSample: 4 },
  ]);
  assert.deepEqual(findings!.map(({ path }): string => path), ["phonemeChunks[1]", "phonemeChunks[2]", "phonemeChunks[3]"]);
});
