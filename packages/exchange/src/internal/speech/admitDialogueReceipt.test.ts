import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";

import { createDialogueReceiptFixture } from "../test/engine/createDialogueReceiptFixture";
import { admitDialogueReceipt } from "./admitDialogueReceipt";

const SAMPLES: Float32Array = Float32Array.from(
  { length: 2400 },
  (_: unknown, index: number): number => 0.3 * Math.sin((2 * Math.PI * 220 * index) / 24_000),
);

const CHUNKS: IAutoMovieProductionTtsReceipt["phonemeChunks"] = [
  { phonemes: "həˈloʊ", startSample: 0, endSample: 1200 },
  { phonemes: "wɜːld", startSample: 1200, endSample: 2400 },
];

/** Admit the 24 kHz "hello" line at 48 kHz after an optional receipt edit. */
function admit(
  edit?: (receipt: IAutoMovieProductionTtsReceipt) => void,
  overrides: Partial<IAutoMovieAdmitProductionTtsReceipt.IProps> = {},
  chunks: IAutoMovieProductionTtsReceipt["phonemeChunks"] = CHUNKS,
): IAutoMovieAdmitProductionTtsReceipt.IResult {
  const fixture: ReturnType<typeof createDialogueReceiptFixture> = createDialogueReceiptFixture({
    line: "hello",
    text: "Hello world.",
    samples: SAMPLES,
    sampleRate: 24_000,
    phonemeChunks: chunks,
    ...(edit === undefined ? {} : { edit }),
  });
  return admitDialogueReceipt({
    line: { id: "hello", text: "Hello world." },
    pcmPath: "lines/hello.wav",
    pcm: fixture.pcm,
    receiptPath: "lines/hello.json",
    receipt: fixture.receiptBytes,
    sampleRate: 48_000,
    ...overrides,
  });
}

describe("admitDialogueReceipt", (): void => {
  test("identifies malformed bytes and non-object JSON before reading PCM", (): void => {
    const input: IAutoMovieAdmitProductionTtsReceipt.IProps = {
      line: { id: "a", text: "Hello" },
      pcmPath: "audio.wav",
      pcm: new Uint8Array(),
      receiptPath: "receipt.json",
      receipt: Uint8Array.of(0xc3),
      sampleRate: 48000,
    };
    assert.throws((): ReturnType<typeof admitDialogueReceipt> => admitDialogueReceipt(input), /"receipt.json" \[json\].*UTF-8/u);
    assert.throws(
      (): ReturnType<typeof admitDialogueReceipt> => admitDialogueReceipt({ ...input, receipt: new TextEncoder().encode("[]") }),
      /\[json\].*not a JSON object/u,
    );
  });

  test("admits the matching line and resamples its mono float PCM to the output rate", (): void => {
    const admitted: IAutoMovieAdmitProductionTtsReceipt.IResult = admit();
    assert.equal(admitted.receipt.line, "hello");
    assert.equal(admitted.audio.sourceSampleRate, 24_000);
    assert.equal(admitted.audio.processing.kind, "resample");
    assert.equal(admitted.audio.samples.length, 4800);
    // At the source rate the samples are the file's own.
    const copied: IAutoMovieAdmitProductionTtsReceipt.IResult = admit(undefined, { sampleRate: 24_000 });
    assert.equal(copied.audio.processing.kind, "copy");
    assert.deepEqual(copied.audio.samples, SAMPLES);
  });

  test("admits one-phoneme chunks with an aligner record", (): void => {
    const aligned: IAutoMovieAdmitProductionTtsReceipt.IResult = admit(
      (receipt: IAutoMovieProductionTtsReceipt): void => void (receipt.aligner = { model: "fixture/aligner", revision: "r1" }),
      {},
      [
        { phonemes: "h", startSample: 0, endSample: 400 },
        { phonemes: "ə", startSample: 400, endSample: 800 },
        { phonemes: "l", startSample: 800, endSample: 1200 },
      ],
    );
    assert.equal(aligned.receipt.aligner?.model, "fixture/aligner");
    assert.equal(aligned.receipt.phonemeChunks?.length, 3);
  });

  test("refuses each mismatched field by name", (): void => {
    const cases: readonly [string, () => unknown][] = [
      ["pcmDigest", (): ReturnType<typeof admit> => admit((receipt: IAutoMovieProductionTtsReceipt): void => void (receipt.pcmDigest = `sha256:${"0".repeat(64)}`))],
      ["sourceSamples", (): ReturnType<typeof admit> => admit((receipt: IAutoMovieProductionTtsReceipt): void => void (receipt.sourceSamples = 2399))],
      ["text", (): ReturnType<typeof admit> => admit(undefined, { line: { id: "hello", text: "Hello, world." } })],
      ["line", (): ReturnType<typeof admit> => admit(undefined, { line: { id: "goodbye", text: "Hello world." } })],
      ["cacheKey", (): ReturnType<typeof admit> => admit((receipt: IAutoMovieProductionTtsReceipt): void => void (receipt.inferenceArguments = { speed: 1.1 }))],
      // Past the recorded sample count.
      ["phonemeChunks[0]", (): ReturnType<typeof admit> => admit(undefined, {}, [{ phonemes: "həˈloʊ", startSample: 0, endSample: 2401 }])],
      // Starting before the previous chunk's end.
      [
        "phonemeChunks[1]",
        (): ReturnType<typeof admit> =>
          admit(undefined, {}, [
            { phonemes: "hə", startSample: 0, endSample: 1300 },
            { phonemes: "loʊ", startSample: 1200, endSample: 2400 },
          ]),
      ],
      ["version", (): ReturnType<typeof admitReceiptText> => admitReceiptText({ version: 6 })],
      ["sourceSampleRate", (): ReturnType<typeof admitStereo> => admitStereo()],
      ["sampleRate", (): ReturnType<typeof admit> => admit(undefined, { sampleRate: 0 })],
      ["sampleRate", (): ReturnType<typeof admit> => admit(undefined, { sampleRate: -1 })],
    ];
    for (const [field, run] of cases)
      assert.throws(run, (error: unknown): boolean => error instanceof Error && error.message.includes(`[${field}]`), field);
  });
});

/** Admit the line with receipt text whose top-level fields are replaced. */
function admitReceiptText(fields: Record<string, unknown>): IAutoMovieAdmitProductionTtsReceipt.IResult {
  const fixture: ReturnType<typeof createDialogueReceiptFixture> = createDialogueReceiptFixture({
    line: "hello",
    text: "Hello world.",
    samples: SAMPLES,
    sampleRate: 24_000,
  });
  const record: Record<string, unknown> = JSON.parse(new TextDecoder().decode(fixture.receiptBytes));
  return admitDialogueReceipt({
    line: { id: "hello", text: "Hello world." },
    pcmPath: "lines/hello.wav",
    pcm: fixture.pcm,
    receiptPath: "lines/hello.json",
    receipt: new TextEncoder().encode(JSON.stringify({ ...record, ...fields })),
    sampleRate: 48_000,
  });
}

/** Admit the line after its WAVE header is rewritten to declare two channels. */
function admitStereo(): IAutoMovieAdmitProductionTtsReceipt.IResult {
  const fixture: ReturnType<typeof createDialogueReceiptFixture> = createDialogueReceiptFixture({
    line: "hello",
    text: "Hello world.",
    samples: SAMPLES,
    sampleRate: 24_000,
  });
  const bytes: Uint8Array = fixture.pcm.slice();
  const view: DataView = new DataView(bytes.buffer);
  // fmt chunk: channels, byte rate and block align of 32-bit float stereo.
  view.setUint16(22, 2, true);
  view.setUint32(28, 24_000 * 8, true);
  view.setUint16(32, 8, true);
  return admitDialogueReceipt({
    line: { id: "hello", text: "Hello world." },
    pcmPath: "lines/hello.wav",
    pcm: bytes,
    receiptPath: "lines/hello.json",
    receipt: fixture.receiptBytes,
    sampleRate: 48_000,
  });
}
