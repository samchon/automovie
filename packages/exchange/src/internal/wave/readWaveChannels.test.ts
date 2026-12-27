import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestAudio } from "../../audio/AutoMovieIngestAudio";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IWaveSource } from "./IWaveSource";
import { readWaveChannels } from "./readWaveChannels";

/** Spec-derived reference sample decoder matching WAVEFORMATEXTENSIBLE rules. */
function referenceDecode(
  bytes: Uint8Array,
  source: IWaveSource,
): { readonly channels: Float32Array[]; readonly findings: IAutoMovieGltfInspection.IFinding[] } {
  const { channels, encoding }: IWaveSource["format"] = source.format;
  const view: DataView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width: number = encoding.containerBits / 8;
  const scale: number = AutoMovieGeometryMath.pow(2, 1 - encoding.containerBits);
  const out: Float32Array[] = Array.from({ length: channels }, (): Float32Array => new Float32Array(source.frames));
  const lost: number[] = new Array<number>(channels).fill(0);
  const firstLost: number[] = new Array<number>(channels).fill(-1);
  let at: number = source.offset;
  for (let frame: number = 0; frame < source.frames; ++frame)
    for (let ch: number = 0; ch < channels; ++ch) {
      let raw: number;
      if (encoding.type === "float")
        raw = width === 4 ? view.getFloat32(at, true) : view.getFloat64(at, true);
      else if (width === 1) raw = (view.getUint8(at) - 128) * scale;
      else if (width === 2) raw = view.getInt16(at, true) * scale;
      else if (width === 3) raw = (view.getUint16(at, true) + view.getInt8(at + 2) * 65_536) * scale;
      else raw = view.getInt32(at, true) * scale;
      const stored: number = Math.fround(raw);
      if (Math.abs(stored) < Infinity) out[ch]![frame] = stored;
      else {
        out[ch]![frame] = 0;
        if (firstLost[ch] === -1) firstLost[ch] = frame;
        lost[ch] = lost[ch]! + 1;
      }
      at += width;
    }
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  for (let ch: number = 0; ch < channels; ++ch)
    if (lost[ch]! > 0)
      findings.push({
        path: `data.channel[${ch}].frame[${firstLost[ch]!}]`,
        reason: `${lost[ch]!} sample(s) from this frame on exceed the 32-bit range and were replaced with 0.`,
      });
  return { channels: out, findings };
}

function makeSource(
  type: "integer" | "float",
  containerBits: number,
  channels: number,
  frames: number,
  offset: number,
  validBits: number = containerBits,
): IWaveSource {
  return {
    format: {
      container: "RIFF",
      header: "wave-format-ex",
      encoding: { type, containerBits, validBits },
      sampleRate: 48_000,
      channels,
      mask: null,
      speakers: Array.from({ length: channels }, (): null => null),
      subFormatGuid: null,
    },
    offset,
    frames,
    findings: [],
  };
}

function writeSamplePayload(
  type: "integer" | "float",
  bits: number,
  channels: number,
  frames: number,
): Uint8Array {
  const width: number = bits / 8;
  const total: number = frames * channels;
  const payload: Uint8Array = new Uint8Array(total * width);
  const view: DataView = new DataView(payload.buffer);
  for (let i: number = 0; i < total; ++i) {
    const at: number = i * width;
    if (type === "integer") {
      if (bits === 8) {
        const edge: readonly number[] = [0, 1, 127, 128, 129, 254, 255];
        view.setUint8(at, i < edge.length ? edge[i]! : (i * 37) & 0xff);
      } else if (bits === 16) {
        const edge: readonly number[] = [-32768, -32767, -1, 0, 1, 32766, 32767];
        view.setInt16(at, i < edge.length ? edge[i]! : ((i * 1999) % 65536) - 32768, true);
      } else if (bits === 24) {
        const edge: readonly number[] = [-8_388_608, -8_388_607, -65_536, -1, 0, 1, 65_535, 8_388_606, 8_388_607];
        const code: number = i < edge.length ? edge[i]! : ((i * 73_217) % 16_777_216) - 8_388_608;
        view.setUint16(at, code & 0xffff, true);
        view.setInt8(at + 2, code >> 16);
      } else {
        const edge: readonly number[] = [-2_147_483_648, -2_147_483_647, -1, 0, 1, 2_147_483_646, 2_147_483_647];
        view.setInt32(at, i < edge.length ? edge[i]! : (i * 265_443_576) | 0, true);
      }
    } else if (bits === 32) {
      const edge: readonly number[] = [-0, 0, -1, 1, 1e-40, -1e-40, Number.NaN, Infinity, -Infinity, 0.375];
      view.setFloat32(at, i < edge.length ? edge[i]! : Math.fround(((i % 17) - 8) / 13), true);
    } else {
      const edge: readonly number[] = [-0, 0, -1, 1, 1e-40, -1e300, 1e300, Number.NaN, Infinity, -Infinity, 1.5, -0.25];
      view.setFloat64(at, i < edge.length ? edge[i]! : ((i % 23) - 11) / 19, true);
    }
  }
  return payload;
}

function buildPcm16Wave(channels: number, frames: number): Uint8Array {
  const align: number = channels * 2;
  const dataSize: number = frames * align;
  const buf: Uint8Array = new Uint8Array(44 + dataSize);
  const view: DataView = new DataView(buf.buffer);
  const writeTag = (at: number, tag: string): void => {
    for (let i: number = 0; i < 4; ++i) buf[at + i] = tag.charCodeAt(i);
  };
  writeTag(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeTag(8, "WAVE");
  writeTag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, 8_000, true);
  view.setUint32(28, 8_000 * align, true);
  view.setUint16(32, align, true);
  view.setUint16(34, 16, true);
  writeTag(36, "data");
  view.setUint32(40, dataSize, true);
  for (let i: number = 0; i < frames * channels; ++i)
    view.setInt16(44 + i * 2, ((i * 521) % 65536) - 32768, true);
  return buf;
}

describe("readWaveChannels", (): void => {
  test("matches spec reference bit-identically across all 6 encodings, channel layouts, and byte alignments", (): void => {
    const encodings: readonly (readonly ["integer" | "float", number])[] = [
      ["integer", 8],
      ["integer", 16],
      ["integer", 24],
      ["integer", 32],
      ["float", 32],
      ["float", 64],
    ];
    for (const [type, bits] of encodings) {
      for (const channels of [1, 2, 6]) {
        const frames: number = 19;
        const payload: Uint8Array = writeSamplePayload(type, bits, channels, frames);
        for (const viewShift of [0, 1, 2, 3, 5, 7]) {
          for (const dataOffset of [0, 4, 5, 8]) {
            const backing: ArrayBuffer = new ArrayBuffer(viewShift + dataOffset + payload.byteLength + 4);
            const bytes: Uint8Array = new Uint8Array(backing, viewShift, dataOffset + payload.byteLength);
            bytes.set(payload, dataOffset);
            const source: IWaveSource = makeSource(type, bits, channels, frames, dataOffset);
            const actualFindings: IAutoMovieGltfInspection.IFinding[] = [];
            const actual: Float32Array[] = readWaveChannels(bytes, source, actualFindings);
            const expected = referenceDecode(bytes, source);

            assert.equal(actual.length, channels, `${type}${bits} ch=${channels} shift=${viewShift} off=${dataOffset}`);
            assert.deepEqual(actualFindings, expected.findings, `${type}${bits} findings`);
            for (let ch: number = 0; ch < channels; ++ch) {
              assert.equal(actual[ch]!.length, frames);
              for (let f: number = 0; f < frames; ++f)
                assert.ok(
                  Object.is(actual[ch]![f], expected.channels[ch]![f]),
                  `${type}${bits} ch=${ch}/${channels} f=${f} shift=${viewShift} off=${dataOffset}: got ${actual[ch]![f]} expected ${expected.channels[ch]![f]}`,
                );
            }
          }
        }
      }
    }
  });

  test("guards aligned typed-array fast paths and O(1) source metadata reads with unaligned positive control", (): void => {
    const cases: readonly (readonly ["integer" | "float", number, number])[] = [
      ["integer", 8, 1],
      ["integer", 16, 2],
      ["integer", 24, 3],
      ["integer", 32, 4],
      ["float", 32, 4],
      ["float", 64, 8],
    ];
    for (const [type, bits, width] of cases) {
      for (const frames of [256, 512]) {
        const channels: number = 2;
        const payload: Uint8Array = writeSamplePayload(type, bits, channels, frames);
        const backing: ArrayBuffer = new ArrayBuffer(8 + payload.byteLength);
        const bytes: Uint8Array = new Uint8Array(backing, 0, 8 + payload.byteLength);
        bytes.set(payload, 8);
        const rawSource: IWaveSource = makeSource(type, bits, channels, frames, 8);

        let frameReads: number = 0;
        let byteLengthReads: number = 0;
        const watchedSource: IWaveSource = new Proxy(rawSource, {
          get(target: IWaveSource, prop: string | symbol, receiver: unknown): unknown {
            if (prop === "frames") ++frameReads;
            return Reflect.get(target, prop, receiver);
          },
        });
        const watchedBytes: Uint8Array = new Proxy(bytes, {
          get(target: Uint8Array, prop: string | symbol): unknown {
            if (prop === "byteLength") ++byteLengthReads;
            const value: unknown = Reflect.get(target, prop, target);
            return typeof value === "function" ? value.bind(target) : value;
          },
        });

        const decoded: Float32Array[] = readWaveChannels(watchedBytes, watchedSource, []);
        assert.equal(decoded[0]!.length, frames);
        // O(1) source.frames reads regardless of N vs 2N (old loop read frames+1 times).
        assert.ok(frameReads <= 2, `${type}${bits} frames=${frames}: frameReads=${frameReads}`);
        // Aligned typed-array & direct-byte paths construct zero DataView instances.
        assert.equal(byteLengthReads, 0, `${type}${bits} frames=${frames}: byteLengthReads=${byteLengthReads}`);

        // Positive control: unaligned multi-byte views take the DataView fallback and stay bit-identical.
        if (width === 2 || width === 4 || width === 8) {
          const oddBacking: ArrayBuffer = new ArrayBuffer(1 + 8 + payload.byteLength);
          const oddBytes: Uint8Array = new Uint8Array(oddBacking, 1, 8 + payload.byteLength);
          oddBytes.set(payload, 8);
          let oddByteLengthReads: number = 0;
          const watchedOdd: Uint8Array = new Proxy(oddBytes, {
            get(target: Uint8Array, prop: string | symbol): unknown {
              if (prop === "byteLength") ++oddByteLengthReads;
              const value: unknown = Reflect.get(target, prop, target);
              return typeof value === "function" ? value.bind(target) : value;
            },
          });
          const oddDecoded: Float32Array[] = readWaveChannels(watchedOdd, rawSource, []);
          assert.ok(oddByteLengthReads > 0, `unaligned ${type}${bits} should use DataView fallback`);
          for (let ch: number = 0; ch < channels; ++ch)
            for (let f: number = 0; f < frames; ++f)
              assert.ok(Object.is(oddDecoded[ch]![f], decoded[ch]![f]), `unaligned parity ${type}${bits}`);
        }
      }
    }

    // Empty frames bypasses buffer access entirely.
    const emptyBytes: Uint8Array = new Uint8Array(16);
    let emptyBufferReads: number = 0;
    const watchedEmpty: Uint8Array = new Proxy(emptyBytes, {
      get(target: Uint8Array, prop: string | symbol): unknown {
        if (prop === "buffer" || prop === "byteLength") ++emptyBufferReads;
        return Reflect.get(target, prop, target);
      },
    });
    const empty = readWaveChannels(watchedEmpty, makeSource("integer", 16, 2, 0, 8), []);
    assert.equal(empty.length, 2);
    assert.equal(empty[0]!.length, 0);
    assert.equal(emptyBufferReads, 0);
  });

  test("parses the WAVE header once in AutoMovieIngestAudio.decodeAsset", (): void => {
    const bytes: Uint8Array = buildPcm16Wave(2, 32);
    let headerReads: number = 0;
    const watched: Uint8Array = new Proxy(bytes, {
      get(target: Uint8Array, prop: string | symbol): unknown {
        if (prop === "0") ++headerReads;
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const asset: AutoMovieIngestAudio.IAsset = AutoMovieIngestAudio.decodeAsset({
      path: "single-parse.wav",
      bytes: watched,
      sampleRate: 8_000,
    });
    assert.equal(asset.sourceFrames, 32);
    assert.equal(headerReads, 1);
  });
});
