import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";

import type { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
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
): AutoMovieIngestAudio.IAdmission {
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

function paths({ findings }: AutoMovieIngestAudio.IAdmission): string[] {
  return (findings ?? []).map(({ path }): string => path);
}

describe("admitDialogueReceipt", (): void => {
  test("builds one WAVE without joining separate header and payload buffers", (): void => {
    for (const size of [8, 16]) {
      const input = new Float32Array(size + 2).fill(0.5);
      input[1] = -0;
      const samples = input.subarray(1, size + 1);
      const join = vi.spyOn(Buffer, "concat");
      let fixture: ReturnType<typeof createDialogueReceiptFixture>;
      try {
        fixture = createDialogueReceiptFixture({
          line: "speech", text: "Hello", samples, sampleRate: 24_000,
        });
        assert.equal(join.mock.calls.length, 0);
      } finally {
        join.mockRestore();
      }
      const bytes = new DataView(fixture.pcm.buffer, fixture.pcm.byteOffset);
      assert.equal(bytes.getUint32(40, true), 4 * size);
      assert.equal(bytes.getFloat32(44, true), -0);
      assert.equal(bytes.getFloat32(44 + 4 * (size - 1), true), 0.5);
      assert.equal(fixture.receipt.sourceSamples, size);
    }
  });

  test("accepts native signed zero with one header read and no redundant sample writes", (): void => {
    const counts: number[][] = [];
    const findings: string[][] = [];
    const digits: boolean[][] = [];
    const little: boolean = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
    for (const size of [8, 16]) {
      const samples: Float32Array = new Float32Array(size);
      samples[1] = -0;
      samples[size - 1] = 0.25;
      const fixture = createDialogueReceiptFixture({
        line: "hello", text: "Hello world.", samples, sampleRate: 24_000,
      });
      let headers = 0;
      const pcm = new Proxy(fixture.pcm, {
        get(target, key) {
          if (key === "0") headers++;
          return Reflect.get(target, key, target);
        },
      });
      const write = vi.spyOn(DataView.prototype, "setFloat32");
      let result: AutoMovieIngestAudio.IAdmission;
      try {
        result = admitDialogueReceipt({
          line: { id: "hello", text: "Hello world." },
          pcmPath: "hello.wav", pcm,
          receiptPath: "hello.json", receipt: fixture.receiptBytes,
          sampleRate: 24_000,
        });
        counts.push([headers, write.mock.calls.length]);
      } finally {
        write.mockRestore();
      }
      findings.push(paths(result));
      fixture.pcm.fill(0);
      digits.push([
        result.receipt.pcmDigest === fixture.receipt.pcmDigest,
        result.audio.samples.length === size && samples.every((v, i) => Object.is(v, result.audio.samples[i])),
      ]);
    }
    assert.deepEqual({ counts, findings, digits }, {
      counts: [[1, little ? 0 : 8], [1, little ? 0 : 16]],
      findings: [[], []],
      digits: [[true, true], [true, true]],
    });

    // Reject a malformed WAVE header before reading any payload bytes, and verify mismatched rate resamples.
    const bad = new Uint8Array(64);
    let payloadReads: number = 0;
    const trackedBad = new Proxy(bad, {
      get(target, key) {
        if (typeof key === "string" && Number(key) >= 44) ++payloadReads;
        return Reflect.get(target, key, target);
      },
    });
    assert.throws(() =>
      admitDialogueReceipt({
        line: { id: "hello", text: "Hello world." },
        pcmPath: "bad.wav",
        pcm: trackedBad,
        receiptPath: "bad.json",
        receipt: new Uint8Array(),
        sampleRate: 24_000,
      }),
    );
    assert.equal(payloadReads, 0);

    // Rate-specific control: equal-rate stays at 0 resampling passes while 24 kHz -> 48 kHz runs 1 pass.
    for (const size of [16, 32]) {
      const samples: Float32Array = new Float32Array(size).fill(0.25);
      const fixture = createDialogueReceiptFixture({
        line: "hello",
        text: "Hello world.",
        samples,
        sampleRate: 24_000,
      });
      const OriginalFloat64Array: Float64ArrayConstructor = globalThis.Float64Array;
      const runWithCount = (targetRate: number): { readonly admitted: AutoMovieIngestAudio.IAdmission; readonly resamples: number } => {
        let resamples: number = 0;
        globalThis.Float64Array = new Proxy(OriginalFloat64Array, {
          construct(
            target: Float64ArrayConstructor,
            argArray: unknown[],
            newTarget: Function,
          ): Float64Array {
            ++resamples;
            return Reflect.construct(target, argArray, newTarget) as Float64Array;
          },
        });
        try {
          return {
            admitted: admitDialogueReceipt({
              line: { id: "hello", text: "Hello world." },
              pcmPath: "hello.wav",
              pcm: fixture.pcm,
              receiptPath: "hello.json",
              receipt: fixture.receiptBytes,
              sampleRate: targetRate,
            }),
            resamples,
          };
        } finally {
          globalThis.Float64Array = OriginalFloat64Array;
        }
      };
      const equal = runWithCount(24_000);
      const mismatch = runWithCount(48_000);
      assert.deepEqual(
        [equal.resamples, equal.admitted.audio.processing.kind, equal.admitted.audio.samples.length],
        [0, "copy", size],
      );
      assert.deepEqual(
        [mismatch.resamples, mismatch.admitted.audio.processing.kind, mismatch.admitted.audio.samples.length],
        [1, "resample", size * 2],
      );
    }
  });

  test("returns the sound beside a receipt that it cannot parse", (): void => {
    for (const [receipt, reason] of [
      [Uint8Array.of(0xc3), /not UTF-8 JSON/u],
      [new TextEncoder().encode("[]"), /not a JSON object/u],
    ] as const) {
      const admitted: AutoMovieIngestAudio.IAdmission = admit(undefined, { receipt, sampleRate: 24_000 });
      assert.deepEqual(paths(admitted), ["json"]);
      assert.match(admitted.findings![0]!.reason, reason);
      assert.deepEqual(admitted.audio.samples, SAMPLES);
      assert.deepEqual([admitted.receipt.line, admitted.receipt.sourceSamples, admitted.receipt.model], ["hello", 2400, ""]);
    }
  });

  test("admits the matching line and resamples its mono float PCM to the output rate", (): void => {
    const admitted: IAutoMovieAdmitProductionTtsReceipt.IResult = admit();
    assert.equal(admitted.receipt.line, "hello");
    assert.equal(admitted.audio.sourceSampleRate, 24_000);
    assert.equal(admitted.audio.processing.kind, "resample");
    assert.equal(admitted.audio.samples.length, 4800);
    assert.deepEqual(paths(admitted), []);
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

  test("names each mismatched field and returns the measured facts", (): void => {
    const cases: readonly [string, () => AutoMovieIngestAudio.IAdmission][] = [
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
      ["conditioning", (): ReturnType<typeof admitReceiptText> => admitReceiptText({ conditioning: null })],
      ["aligner", (): ReturnType<typeof admitReceiptText> => admitReceiptText({ aligner: "r1" })],
      ["runtimeAssets", (): ReturnType<typeof admitReceiptText> => admitReceiptText({ runtimeAssets: null })],
      ["generatorProvenance", (): ReturnType<typeof admitReceiptText> => admitReceiptText({ generatorProvenance: null })],
      ["sampleRate", (): ReturnType<typeof admit> => admit(undefined, { sampleRate: 0 })],
      ["sampleRate", (): ReturnType<typeof admit> => admit(undefined, { sampleRate: -1 })],
    ];
    const { sourceSampleRate, sourceSamples, pcmDigest }: IAutoMovieProductionTtsReceipt = admit().receipt;
    for (const [field, run] of cases) {
      const admitted: AutoMovieIngestAudio.IAdmission = run();
      assert.deepEqual(paths(admitted), [field]);
      assert.deepEqual(
        [admitted.receipt.sourceSampleRate, admitted.receipt.sourceSamples, admitted.receipt.pcmDigest],
        [sourceSampleRate, sourceSamples, pcmDigest],
        field,
      );
      // A wanted rate that is none leaves the 24 kHz of the file.
      assert.equal(admitted.audio.samples.length, field === "sampleRate" ? 2400 : 4800, field);
    }
  });

  test("mixes a sound of two channels and tells that the receipt speaks of one", (): void => {
    const admitted: AutoMovieIngestAudio.IAdmission = admitStereo();
    assert.deepEqual(paths(admitted), ["pcm", "sourceSamples", "pcmDigest"]);
    // 2400 numbers are 1200 frames of two channels, twice as many at 48 kHz.
    assert.equal(admitted.audio.samples.length, 2400);
    assert.equal(admitted.audio.processing.kind, "downmix-resample");
  });
});

/** Admit the line with receipt text whose top-level fields are replaced. */
function admitReceiptText(fields: Record<string, unknown>): AutoMovieIngestAudio.IAdmission {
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
function admitStereo(): AutoMovieIngestAudio.IAdmission {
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
