import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import { resampleProductionAudio } from "./resampleProductionAudio";

/** One chunk with its pad byte. */
function chunk(id: string, body: Buffer, size: number = body.length): Buffer {
  const head: Buffer = Buffer.alloc(8);
  head.write(id, 0, "latin1");
  head.writeUInt32LE(size, 4);
  return Buffer.concat([head, body, Buffer.alloc(body.length % 2)]);
}

/** A WAVE file of the given sample bytes. */
function wave(props: {
  tag: number;
  bits: number;
  channels: number;
  data: readonly number[];
  mask?: number;
  valid?: number;
  long?: boolean;
}): Uint8Array {
  const { tag, bits, channels, mask, long = false } = props;
  const align: number = (channels * bits) / 8;
  const fmt: Buffer = Buffer.alloc(mask === undefined ? 16 : 40);
  fmt.writeUInt16LE(mask === undefined ? tag : 0xfffe, 0);
  fmt.writeUInt16LE(channels, 2);
  fmt.writeUInt32LE(8000, 4);
  fmt.writeUInt32LE(8000 * align, 8);
  fmt.writeUInt16LE(align, 12);
  fmt.writeUInt16LE(bits, 14);
  if (mask !== undefined) {
    fmt.writeUInt16LE(22, 16);
    fmt.writeUInt16LE(props.valid ?? bits, 18);
    fmt.writeUInt32LE(mask, 20);
    fmt.writeUInt16LE(tag, 24);
    Buffer.from("000000001000800000aa00389b71", "hex").copy(fmt, 26);
  }
  const data: Buffer = Buffer.from(props.data);
  const size: number | undefined = long ? 0xffffffff : undefined;
  const chunks: Buffer = Buffer.concat([
    chunk("fmt ", fmt),
    chunk("data", data, size ?? data.length),
  ]);
  const ds64: Buffer = Buffer.alloc(28);
  ds64.writeBigUInt64LE(BigInt(4 + 36 + chunks.length), 0);
  ds64.writeBigUInt64LE(BigInt(data.length), 8);
  const body: Buffer = Buffer.concat([
    Buffer.from("WAVE", "latin1"),
    ...(long ? [chunk("ds64", ds64)] : []),
    chunks,
  ]);
  const head: Buffer = Buffer.alloc(8);
  head.write(long ? "RF64" : "RIFF", 0, "latin1");
  head.writeUInt32LE(size ?? body.length, 4);
  return new Uint8Array(Buffer.concat([head, body]));
}

function decode(
  bytes: Uint8Array,
  change: Partial<AutoMovieIngestAudio.ISoundProps> = {},
): AutoMovieIngestAudio.ISound {
  return AutoMovieIngestAudio.decodeSound({ path: "a.wav", bytes, ...change });
}

function paths({ findings }: AutoMovieIngestAudio.ISound): string[] {
  return (findings ?? []).map(({ path }): string => path);
}

/** Little-endian bytes of a signed number. */
function le(value: number, width: number): number[] {
  return Array.from({ length: width }, (_: unknown, index: number): number =>
    Number(BigInt.asUintN(8, BigInt(value) >> BigInt(8 * index))),
  );
}

describe("AutoMovieIngestAudio.decodeSound", (): void => {
  test("routes unit rows without remixing and keeps repeated outputs independent", (): void => {
    for (const size of [8, 16]) {
      const bytes = wave({
        tag: 1, bits: 8, channels: 2, data: Array.from({ length: size * 2 }, (_, i) => i % 2 ? 160 : 64),
      });
      const round = vi.spyOn(Math, "fround");
      let sound: AutoMovieIngestAudio.ISound;
      let rounds: number;
      try {
        sound = decode(bytes, { matrix: [[0, 1], [1, 0], [0, 1], [0, 0]] });
        rounds = round.mock.calls.length;
      } finally {
        round.mockRestore();
      }
      assert.deepEqual(sound.channels, [0.25, -0.5, 0.25, 0].map((v) => new Float32Array(size).fill(v)));
      sound.channels[0]![0] = 1;
      assert.equal(sound.channels[2]![0], 0.25);
      assert.equal(rounds, 0);
    }
  });

  test("scales every width of whole numbers to its own range", (): void => {
    const eight = decode(wave({ tag: 1, bits: 8, channels: 1, data: [0, 128, 255] }));
    assert.deepEqual(eight.channels, [Float32Array.of(-1, 0, 127 / 128)]);
    for (const bits of [16, 24, 32]) {
      const top: number = 2 ** (bits - 1);
      const { channels, format } = decode(
        wave({
          tag: 1,
          bits,
          channels: 1,
          data: [-top, 0, top - 1].flatMap((code: number): number[] => le(code, bits / 8)),
        }),
      );
      assert.deepEqual(channels, [Float32Array.of(-1, 0, (top - 1) / top)]);
      assert.deepEqual(format.encoding, { type: "integer", containerBits: bits, validBits: bits });
    }
    // Twenty bits fill the upper part of three bytes.
    const twenty = decode(
      wave({ tag: 1, bits: 24, valid: 20, channels: 1, mask: 4, data: le(2 ** 22, 3) }),
    );
    assert.deepEqual(twenty.channels, [Float32Array.of(0.5)]);
  });

  test("copies fractions of both widths as stored", (): void => {
    const long: Buffer = Buffer.alloc(16);
    long.writeDoubleLE(1.5, 0);
    long.writeDoubleLE(-0.25, 8);
    const { channels } = decode(wave({ tag: 3, bits: 64, channels: 2, data: [...long] }));
    assert.deepEqual(channels, [Float32Array.of(1.5), Float32Array.of(-0.25)]);
  });

  test("keeps the channels of a surround file apart and names their speakers", (): void => {
    const data: number[] = [1, 2, 3, 4, 5, 6].flatMap((code: number): number[] => le(code * 1024, 2));
    const surround = decode(wave({ tag: 1, bits: 16, channels: 6, mask: 0x3f, data }));
    assert.deepEqual(surround.format.speakers, [
      "front-left", "front-right", "front-center", "low-frequency", "back-left", "back-right",
    ]);
    assert.deepEqual(
      surround.channels.map((channel: Float32Array): number => channel[0]! * 32),
      [1, 2, 3, 4, 5, 6],
    );
    assert.equal(surround.matrix, null);
    // Fewer bits than channels leave the rest without a speaker.
    assert.deepEqual(
      decode(wave({ tag: 1, bits: 16, channels: 6, mask: 0x3, data })).format.speakers,
      ["front-left", "front-right", null, null, null, null],
    );
    const mixed = decode(wave({ tag: 1, bits: 16, channels: 6, mask: 0x3f, data }), {
      matrix: [[1, 0, 1, 0, 0, 0], [0, 1, 1, 0, 0, 0]],
    });
    assert.deepEqual(mixed.channels.map(([sample]): number => sample! * 32), [4, 5]);
  });

  test("mixes two channels to the mean that the mono reader gives", (): void => {
    const bytes: Uint8Array = wave({
      tag: 1,
      bits: 16,
      channels: 2,
      data: [-32768, 1, 12345, 32767, 3, -7].flatMap((code: number): number[] => le(code, 2)),
    });
    assert.deepEqual(
      decode(bytes, { matrix: [[0.5, 0.5]] }).channels[0],
      AutoMovieIngestAudio.decodeAsset({ path: "a.wav", bytes, sampleRate: 8000 }).samples,
    );
  });

  test("reads an RF64 file by the sizes of its ds64 chunk", (): void => {
    const file = { tag: 1, bits: 16, channels: 1, data: le(-32768, 2) };
    const long = decode(wave({ ...file, long: true }));
    assert.equal(long.format.container, "RF64");
    assert.deepEqual(long.channels, decode(wave(file)).channels);
  });

  test("reads an RF64 file without long sizes up to its end", (): void => {
    const file = { tag: 1, bits: 16, channels: 1, data: le(-32768, 2) };
    const bytes: Uint8Array = wave({ ...file, long: true });
    bytes.set(Buffer.from("junk", "latin1"), 12);
    const long = decode(bytes);
    assert.deepEqual(long.channels, [Float32Array.of(-1)]);
    // No chunk states the sizes, which the container and the data ask for.
    assert.deepEqual(paths(long), ["ds64", "ds64", "ds64"]);
  });

  test("tells where a header contradicts itself and reads by the rest", (): void => {
    const plain = { tag: 1, bits: 16, channels: 1, data: le(2 ** 14, 2) };
    const masked = { ...plain, mask: 4 };
    const cases: readonly [string[], Uint8Array, (view: DataView) => void][] = [
      [["average-bytes-per-second"], wave(plain), (view): void => view.setUint32(28, 1, true)],
      [["block-align"], wave(plain), (view): void => view.setUint16(32, 9, true)],
      // Sixteen thousand bytes per second of two bytes a frame are 8000 Hz.
      [["sample-rate"], wave(plain), (view): void => view.setUint32(24, 0, true)],
      [["riff-size"], wave(plain), (view): void => view.setUint32(4, 0, true)],
      [["extensible.cbSize"], wave(masked), (view): void => view.setUint16(36, 0, true)],
      [["extensible.valid-bits"], wave(masked), (view): void => view.setUint16(38, 17, true)],
    ];
    for (const [places, bytes, change] of cases) {
      change(new DataView(bytes.buffer, bytes.byteOffset));
      const sound = decode(bytes);
      assert.deepEqual(paths(sound), places);
      assert.deepEqual(sound.channels, [Float32Array.of(0.5)], places[0]);
      assert.equal(sound.sampleRate, 8000, places[0]);
      assert.equal(sound.format.encoding.validBits, 16, places[0]);
    }
  });

  test("takes the first of two chunks and gives no sample for empty data", (): void => {
    const bytes: Buffer = Buffer.concat([
      wave({ tag: 1, bits: 16, channels: 1, data: le(2 ** 14, 2) }), chunk("data", Buffer.from([1, 1])),
    ]);
    bytes.writeUInt32LE(bytes.length - 8, 4);
    const twice = decode(new Uint8Array(bytes));
    assert.deepEqual(twice.channels, [Float32Array.of(0.5)]);
    assert.deepEqual(paths(twice), ["duplicate-data"]);
    const empty = decode(wave({ tag: 1, bits: 16, channels: 2, data: [] }), { sampleRate: 16_000 });
    assert.deepEqual(empty.channels, [new Float32Array(0), new Float32Array(0)]);
    assert.deepEqual(paths(empty), ["empty-data"]);
  });

  test("fits a matrix of another width and keeps the rate of the file for one of zero", (): void => {
    const bytes: Uint8Array = wave({ tag: 1, bits: 16, channels: 2, data: [...le(2 ** 14, 2), ...le(2 ** 13, 2)] });
    const fitted = decode(bytes, { matrix: [[1], [0, 2, 5]], sampleRate: 0 });
    assert.deepEqual(fitted.matrix, [[1, 0], [0, 2]]);
    assert.deepEqual(fitted.channels, [Float32Array.of(0.5), Float32Array.of(0.5)]);
    assert.equal(fitted.sampleRate, 8000);
    assert.deepEqual(paths(fitted), ["decode-rate", "matrix[0]", "matrix[1]"]);
  });

  test("replaces 64-bit samples beyond the 32-bit range with zero and names them in findings", (): void => {
    const stored: Buffer = Buffer.alloc(32);
    for (const [place, value] of [0.25, -1e300, 1e300, -0.5].entries()) stored.writeDoubleLE(value, 8 * place);
    const bytes: Uint8Array = wave({ tag: 3, bits: 64, channels: 2, data: [...stored] });

    const sound: AutoMovieIngestAudio.ISound = decode(bytes);
    assert.deepEqual(sound.channels, [
      Float32Array.of(0.25, 0),
      Float32Array.of(0, -0.5),
    ]);
    assert.deepEqual(paths(sound), [
      "data.channel[0].frame[1]",
      "data.channel[1].frame[0]",
    ]);

    const asset: AutoMovieIngestAudio.IAsset = AutoMovieIngestAudio.decodeAsset({
      path: "bad.wav",
      bytes,
      sampleRate: 8000,
    });
    assert.deepEqual(asset.samples, Float32Array.of(0.125, -0.25));
    assert.ok(
      (asset.findings ?? []).some(
        ({ path }): boolean => path === "data.channel[0].frame[1]",
      ),
    );
  });

  test("charges only the sample buffers live together during routing, mixing and resampling", (): void => {
    const bytes: Uint8Array = wave({ tag: 1, bits: 16, channels: 2, data: [0, 0, 0, 0] });
    for (const [change, held] of [
      [{ matrix: [[0.5, 0.5]] }, 12],
      [{ sampleRate: 16_000 }, 24],
      [{ matrix: [[0.5, 0.5]], sampleRate: 16_000 }, 12],
      [{ matrix: [[1, 0], [0, 1]] }, 8],
      [{ matrix: [[1, 0], [1, 0]] }, 12],
      [{ matrix: [[0, 0]] }, 12],
      [{ sampleRate: 1 }, 8],
    ] as const) {
      assert.throws(() => decode(bytes, { ...change, maxBytes: held - 1 }), /\[maxBytes\]/u);
      assert.equal(decode(bytes, { ...change, maxBytes: held }).frames, 1);
    }
  });

  test("refuses samples past the budget and a file whose samples it cannot read", (): void => {
    const bytes: Uint8Array = wave({ tag: 1, bits: 16, channels: 2, data: [0, 0, 0, 0] });
    assert.throws(() => decode(bytes, { maxBytes: 7 }), /\[maxBytes\]/u);
    assert.equal(decode(bytes, { maxBytes: 8 }).frames, 1);
    assert.throws(() => decode(wave({ tag: 2, bits: 16, channels: 1, data: [] })), /\[unsupported-wave-precision\]/u);
    assert.throws(() => decode(wave({ tag: 1, bits: 16, channels: 0, data: [] })), /\[wave-channels\]/u);
    assert.throws(() => decode(bytes.slice(0, 36)), /\[missing-data\]/u);
    assert.throws(() => decode(new Uint8Array(12)), /\[riff-form\]/u);
  });

  test("resamples multi-channel WAVE files bit-identically to single-channel resampling and handles odd-offset buffers", (): void => {
    const frames: number = 120;
    const channels: number = 6;
    const data: number[] = [];
    for (let f: number = 0; f < frames; ++f)
      for (let ch: number = 0; ch < channels; ++ch) {
        const code: number = Math.round(16_000 * Math.sin((f + 1) * 0.2 * (ch + 1)));
        data.push(...le(code, 2));
      }
    const raw: Uint8Array = wave({ tag: 1, bits: 16, channels, mask: 0x3f, data });
    const native = decode(raw);
    const resampled = decode(raw, { sampleRate: 12_000 });
    assert.equal(resampled.channels.length, channels);
    for (let ch: number = 0; ch < channels; ++ch) {
      const expected: Float32Array = resampleProductionAudio(native.channels[ch]!, 8_000, 12_000);
      assert.equal(resampled.channels[ch]!.length, expected.length);
      for (let i: number = 0; i < expected.length; ++i)
        assert.ok(Object.is(resampled.channels[ch]![i], expected[i]), `ch=${ch} i=${i}`);
    }

    // Odd-offset Uint8Array views decode bit-identically to aligned buffers.
    const padded: ArrayBuffer = new ArrayBuffer(raw.byteLength + 3);
    const oddView: Uint8Array = new Uint8Array(padded, 1, raw.byteLength);
    oddView.set(raw);
    const oddDecoded = decode(oddView, { sampleRate: 12_000 });
    for (let ch: number = 0; ch < channels; ++ch)
      for (let i: number = 0; i < resampled.channels[ch]!.length; ++i)
        assert.ok(Object.is(oddDecoded.channels[ch]![i], resampled.channels[ch]![i]), `odd ch=${ch} i=${i}`);
  });
});
