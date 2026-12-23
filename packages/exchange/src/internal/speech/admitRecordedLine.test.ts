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

test("refuses a record of another line, sound, length or order of phonemes", (): void => {
  const cases: readonly [string, object][] = [
    ["line", { line: "goodbye" }],
    ["text", { text: "Hello" }],
    ["soundDigest", { soundDigest: "sha256:" + "0".repeat(64) }],
    ["sourceSampleRate", { sourceSampleRate: 48_000 }],
    ["sourceSamples", { sourceSamples: 3 }],
    ["origin", { origin: "tape" }],
    ["phonemeChunks[0]", { phonemeChunks: [{ phonemes: "h", startSample: 0, endSample: 5 }] }],
    ["phonemeChunks[0]", { phonemeChunks: [null] }],
  ];
  for (const [field, change] of cases)
    assert.throws(
      (): unknown => admit(change),
      (error: unknown): boolean => error instanceof Error && error.message.includes("[" + field + "]"),
      field,
    );
});
