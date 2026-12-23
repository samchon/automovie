import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";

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

/** Little-endian bytes of a signed number. */
function le(value: number, width: number): number[] {
  return Array.from({ length: width }, (_: unknown, index: number): number =>
    Number(BigInt.asUintN(8, BigInt(value) >> BigInt(8 * index))),
  );
}

describe("AutoMovieIngestAudio.decodeSound", (): void => {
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

  test("refuses a matrix of another width, a rate of zero and samples past the budget", (): void => {
    const bytes: Uint8Array = wave({ tag: 1, bits: 16, channels: 2, data: [0, 0, 0, 0] });
    assert.throws(() => decode(bytes, { matrix: [[1]] }), /\[matrix\]/u);
    assert.throws(() => decode(bytes, { sampleRate: 0 }), /\[decode-rate\]/u);
    assert.throws(() => decode(bytes, { maxBytes: 7 }), /\[maxBytes\]/u);
    assert.equal(decode(bytes, { maxBytes: 8 }).frames, 1);
  });
});
