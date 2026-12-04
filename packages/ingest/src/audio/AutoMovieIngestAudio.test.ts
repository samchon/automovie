import type {
  IAutoMovieAdmitProductionTtsReceipt,
  IAutoMovieProductionTtsReceipt,
} from "@automovie/interface";

import {
  createDialogueReceiptFixture,
} from "../../../../test/src/features/internal/createDialogueReceiptFixture";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieIngestAudio } from "../index";

describe("AutoMovieIngestAudio", (): void => {
  test("decodeAsset suppresses images above the source Nyquist frequency", (): void => {
    const tone: Float32Array = Float32Array.from(
      { length: 24_000 },
      (_: unknown, index: number): number =>
        0.5 * Math.sin((2 * Math.PI * 10_000 * index) / 24_000),
    );
    const { pcm }: ReturnType<typeof createDialogueReceiptFixture> =
      createDialogueReceiptFixture({
        line: "tone",
        text: "tone",
        samples: tone,
        sampleRate: 24_000,
      });
    function decode(): Float32Array {
      return AutoMovieIngestAudio.decodeAsset({
        path: "tone.wav",
        bytes: pcm,
        sampleRate: 48_000,
      }).samples;
    }
    const first: Float32Array = decode();
    const second: Float32Array = decode();

    // A window away from the edges, where the converter sees zeros outside.
    const size: number = 8192;
    const start: number = (first.length - size) / 2;
    const windowed: Float64Array = Float64Array.from(
      { length: size },
      (_: unknown, n: number): number => {
        const phase: number = (2 * Math.PI * n) / (size - 1);
        return (
          first[start + n]! *
          (0.35875 -
            0.48829 * Math.cos(phase) +
            0.14128 * Math.cos(2 * phase) -
            0.01168 * Math.cos(3 * phase))
        );
      },
    );
    function magnitude(frequency: number): number {
      let re: number = 0;
      let im: number = 0;
      for (let n: number = 0; n < size; ++n) {
        const angle: number = (-2 * Math.PI * frequency * n) / 48_000;
        re += windowed[n]! * Math.cos(angle);
        im += windowed[n]! * Math.sin(angle);
      }
      return Math.hypot(re, im);
    }
    const bin: number = 48_000 / size;
    let peak: number = 0;
    for (let f: number = 9_900; f <= 10_100; f += bin / 4)
      peak = Math.max(peak, magnitude(f));
    let image: number = 0;
    for (let k: number = Math.ceil(12_000 / bin); k * bin < 24_000; ++k)
      image = Math.max(image, magnitude(k * bin));
    assert.ok(
      20 * Math.log10(image / peak) <= -60,
      "no component above 12 kHz within 60 dB of the tone",
    );
    assert.ok(
      first.length === 48_000 &&
        first.every((x: number, k: number): boolean => x === second[k]),
      "conversion is deterministic and keeps the rate ratio",
    );
  });

  test("decodeAsset preserves both phases at zero-padded WAVE edges", (): void => {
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
    assert.ok(
      result.length === 2 * impulse.length &&
        nclose(result[0]!, 0.45, 2e-8) &&
        nclose(result[lastImpulse]!, 0.45, 2e-8),
      "the integral positions retain the scaled center amplitude",
    );
    assert.ok(
      result.subarray(0, lastImpulse + 1).every(
        (sample: number, index: number): boolean =>
          nclose(sample, result[lastImpulse - index]!, 1e-8),
      ) &&
        result[1]! > 0 &&
        result[1]! < result[0]! &&
        nclose(result[1]!, result[lastImpulse + 1]!, 1e-8),
      "the zero-padded edge responses mirror through both phases",
    );
  });

  test("admitReceipt decodes only the matching line and resident PCM", (): void => {
    const samples: Float32Array = Float32Array.from(
      { length: 2400 },
      (_: unknown, index: number): number =>
        0.3 * Math.sin((2 * Math.PI * 220 * index) / 24_000),
    );
    function admit(
      edit?: (receipt: IAutoMovieProductionTtsReceipt) => void,
      overrides: Partial<IAutoMovieAdmitProductionTtsReceipt.IProps> = {},
      chunks: IAutoMovieProductionTtsReceipt["phonemeChunks"] = [
        { phonemes: "həˈloʊ", startSample: 0, endSample: 1200 },
        { phonemes: "wɜːld", startSample: 1200, endSample: 2400 },
      ],
    ): IAutoMovieAdmitProductionTtsReceipt.IResult {
      const fixture: ReturnType<typeof createDialogueReceiptFixture> =
        createDialogueReceiptFixture({
          line: "hello",
          text: "Hello world.",
          samples,
          sampleRate: 24_000,
          phonemeChunks: chunks,
          ...(edit === undefined ? {} : { edit }),
        });
      return AutoMovieIngestAudio.admitReceipt({
        line: { id: "hello", text: "Hello world." },
        pcmPath: "lines/hello.wav",
        pcm: fixture.pcm,
        receiptPath: "lines/hello.json",
        receipt: fixture.receiptBytes,
        sampleRate: 48_000,
        ...overrides,
      });
    }

    const admitted: IAutoMovieAdmitProductionTtsReceipt.IResult = admit();
    assert.ok(
      admitted.receipt.line === "hello" &&
        admitted.audio.samples.length === 4800 &&
        admitted.audio.sourceSampleRate === 24_000,
      "a valid receipt is admitted and decoded at 48 kHz",
    );

    const refusals: [string, () => unknown, string][] = [
      [
        "digest",
        () =>
          admit(
            (receipt) => void (receipt.pcmDigest = `sha256:${"0".repeat(64)}`),
          ),
        "[pcmDigest]",
      ],
      [
        "sample count",
        () => admit((receipt) => void (receipt.sourceSamples = 2399)),
        "[sourceSamples]",
      ],
      [
        "text",
        () => admit(undefined, { line: { id: "hello", text: "Hello, world." } }),
        "[text]",
      ],
      [
        "line",
        () => admit(undefined, { line: { id: "goodbye", text: "Hello world." } }),
        "[line]",
      ],
      [
        "cache key",
        () =>
          admit((receipt) => void (receipt.inferenceArguments = { speed: 1.1 })),
        "[cacheKey]",
      ],
      [
        "chunk out of range",
        () =>
          admit(undefined, {}, [
            { phonemes: "həˈloʊ", startSample: 0, endSample: 2401 },
          ]),
        "[phonemeChunks[0]]",
      ],
      [
        "overlapping chunk",
        () =>
          admit(undefined, {}, [
            { phonemes: "hə", startSample: 0, endSample: 1300 },
            { phonemes: "loʊ", startSample: 1200, endSample: 2400 },
          ]),
        "[phonemeChunks[1]]",
      ],
      [
        "version 6",
        () =>
          admit((receipt) => void ((receipt as { version: number }).version = 6)),
        "[version]",
      ],
      [
        "stereo",
        () => {
          const stereo: ReturnType<typeof createDialogueReceiptFixture> =
            createDialogueReceiptFixture({
              line: "hello",
              text: "Hello world.",
              samples,
              sampleRate: 24_000,
            });
          const bytes: Uint8Array = stereo.pcm.slice();
          const view: DataView = new DataView(bytes.buffer);
          view.setUint16(22, 2, true);
          view.setUint32(28, 24_000 * 8, true);
          view.setUint16(32, 8, true);
          return AutoMovieIngestAudio.admitReceipt({
            line: { id: "hello", text: "Hello world." },
            pcmPath: "lines/hello.wav",
            pcm: bytes,
            receiptPath: "lines/hello.json",
            receipt: stereo.receiptBytes,
            sampleRate: 48_000,
          });
        },
        "[sourceSampleRate]",
      ],
      ...[0, -1].map((sampleRate: number): [string, () => unknown, string] => [
        `output rate ${sampleRate}`,
        () => admit(undefined, { sampleRate }),
        "[sampleRate]",
      ]),
    ];
    assert.deepEqual(
      refusals
        .filter(([, run, field]) => throwsError(run, field) === false)
        .map(([label]) => label),
      [],
      "each changed field is refused by name",
    );

    const aligned: IAutoMovieAdmitProductionTtsReceipt.IResult = admit(
      (receipt) =>
        void (receipt.aligner = { model: "fixture/aligner", revision: "r1" }),
      {},
      [
        { phonemes: "h", startSample: 0, endSample: 400 },
        { phonemes: "ə", startSample: 400, endSample: 800 },
        { phonemes: "l", startSample: 800, endSample: 1200 },
      ],
    );
    assert.ok(
      aligned.receipt.aligner?.model === "fixture/aligner" &&
        aligned.receipt.phonemeChunks?.length === 3,
      "one-phoneme chunks with an aligner record are admitted",
    );
  });
});
