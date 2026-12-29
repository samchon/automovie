import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieIngestFootage } from "./AutoMovieIngestFootage";

const OPTIONS: IAutoMoviePpmImageDecodeOptions = {
  maxPixels: 64,
  maxHeaderBytes: 256,
  transfer: "srgb",
};

interface IPpmSpan {
  readonly rasterStart: number;
  readonly rasterEnd: number;
}

/** Build one raw Netpbm P6 frame with explicit header text and raw RGB payload. */
function makeP6Frame(header: string, raster: readonly number[]): Uint8Array {
  const head: Uint8Array = new TextEncoder().encode(header);
  const out: Uint8Array = new Uint8Array(head.length + raster.length);
  out.set(head, 0);
  out.set(raster, head.length);
  return out;
}

/** Concatenate `count` distinct 2x2 8-bit P6 frames and return their raster byte spans. */
function makeStream(count: number): {
  readonly bytes: Uint8Array;
  readonly spans: readonly IPpmSpan[];
} {
  const chunks: Uint8Array[] = [];
  const spans: IPpmSpan[] = [];
  let offset: number = 0;
  for (let frame: number = 0; frame < count; ++frame) {
    const header: Uint8Array = new TextEncoder().encode(
      `P6\n# frame ${frame}\n2 2\n255\n`,
    );
    // Top row: (frame, 10, 20), (frame, 30, 40); bottom row: (frame, 50, 60), (frame, 70, 80).
    const raster: readonly number[] = [
      frame,
      10,
      20,
      frame,
      30,
      40,
      frame,
      50,
      60,
      frame,
      70,
      80,
    ];
    const chunk: Uint8Array = new Uint8Array(header.length + raster.length);
    chunk.set(header, 0);
    chunk.set(raster, header.length);
    chunks.push(chunk);
    spans.push({
      rasterStart: offset + header.length,
      rasterEnd: offset + chunk.length,
    });
    offset += chunk.length;
  }
  const bytes: Uint8Array = new Uint8Array(offset);
  let cursor: number = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, cursor);
    cursor += chunk.length;
  }
  return { bytes, spans };
}

/** Wrap a byte buffer in a Proxy that counts reads inside any frame's raster span. */
function trackPixelReads(
  bytes: Uint8Array,
  spans: readonly IPpmSpan[],
): {
  readonly proxy: Uint8Array;
  readonly pixelReads: () => number;
  readonly reset: () => void;
} {
  let reads: number = 0;
  const proxy: Uint8Array = new Proxy(bytes, {
    get(target: Uint8Array, property: string | symbol): unknown {
      if (typeof property === "string" && /^\d+$/u.test(property)) {
        const index: number = Number(property);
        for (const span of spans) {
          if (index >= span.rasterStart && index < span.rasterEnd) {
            ++reads;
            break;
          }
        }
      }
      const value: unknown = Reflect.get(target, property, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  return {
    proxy,
    pixelReads: (): number => reads,
    reset: (): void => {
      reads = 0;
    },
  };
}

describe("AutoMovieIngestFootage", (): void => {
  test("indexes multi-frame streams with zero pixel reads and decodes only requested visible frames", (): void => {
    for (const count of [8, 16]) {
      const { bytes, spans } = makeStream(count);
      const tracked = trackPixelReads(bytes, spans);

      const stream: AutoMovieIngestFootage.IStream =
        AutoMovieIngestFootage.openPpm(tracked.proxy, OPTIONS);
      // Offscreen / unopened frame demand: indexing headers reads 0 raster bytes at both N=8 and N=16.
      assert.equal(tracked.pixelReads(), 0);
      assert.equal(stream.frameCount, count);
      assert.equal(stream.findings, undefined);
      assert.equal(stream.frames.length, count);
      assert.deepEqual(stream.frames[0], { width: 2, height: 2, maximum: 255 });

      // Lazy single visible frame decode reads only that frame's 12 RGB bytes (1/N of eager control).
      const targetIndex: number = count - 3;
      const decoded: AutoMovieIngestFootage.IFrame | null =
        stream.decodeFrame(targetIndex);
      assert.ok(decoded !== null);
      assert.equal(tracked.pixelReads(), 12);
      assert.equal(decoded.width, 2);
      assert.equal(decoded.height, 2);
      assert.equal(decoded.transfer, "srgb");
      assert.equal(decoded.findings, undefined);
      // Top-down RGBA8 layout with opaque alpha 255 on every pixel.
      assert.deepEqual(
        decoded.rgba8,
        Uint8Array.of(
          targetIndex,
          10,
          20,
          255,
          targetIndex,
          30,
          40,
          255,
          targetIndex,
          50,
          60,
          255,
          targetIndex,
          70,
          80,
          255,
        ),
      );

      // Caller ownership: mutating the returned RGBA8 buffer does not affect subsequent decodes.
      decoded.rgba8.fill(0);
      const redrawn: AutoMovieIngestFootage.IFrame | null =
        stream.decodeFrame(targetIndex);
      assert.ok(redrawn !== null);
      assert.equal(redrawn.rgba8[0], targetIndex);
      assert.equal(redrawn.rgba8[3], 255);

      // Eager control decoding all N frames reads N * 12 raster bytes.
      tracked.reset();
      for (let i: number = 0; i < stream.frameCount; ++i)
        assert.ok(stream.decodeFrame(i) !== null);
      assert.equal(tracked.pixelReads(), count * 12);

      // Out-of-range and non-integer indices return null without throwing or reading pixels.
      tracked.reset();
      for (const invalid of [-1, count, count + 5, 1.5, Number.NaN, Number.POSITIVE_INFINITY])
        assert.equal(stream.decodeFrame(invalid), null);
      assert.equal(tracked.pixelReads(), 0);
    }
  });

  test("preserves valid prefix frames on maxFrames cap and malformed trailing headers with findings", (): void => {
    const { bytes, spans } = makeStream(6);
    const tracked = trackPixelReads(bytes, spans);
    const capped: AutoMovieIngestFootage.IStream = AutoMovieIngestFootage.openPpm(
      tracked.proxy,
      { ...OPTIONS, maxFrames: 2 },
    );
    assert.equal(tracked.pixelReads(), 0);
    assert.equal(capped.frameCount, 2);
    assert.equal(capped.decodeFrame(2), null);
    assert.ok(capped.findings !== undefined && capped.findings.length === 1);
    assert.match(capped.findings[0]!.reason, /maxFrames \(2\)/u);

    // Append malformed trailing bytes after two valid frames.
    const twoFrames = makeStream(2);
    const badTail: Uint8Array = new TextEncoder().encode("P5 2 2 255\n1234");
    const combined: Uint8Array = new Uint8Array(
      twoFrames.bytes.length + badTail.length,
    );
    combined.set(twoFrames.bytes, 0);
    combined.set(badTail, twoFrames.bytes.length);
    const partial: AutoMovieIngestFootage.IStream =
      AutoMovieIngestFootage.openPpm(combined, {
        ...OPTIONS,
        transfer: "linear",
      });
    assert.equal(partial.frameCount, 2);
    assert.deepEqual(
      (partial.findings ?? []).map(({ path }): string => path),
      [`byte ${twoFrames.bytes.length}`],
    );
    const second: AutoMovieIngestFootage.IFrame | null = partial.decodeFrame(1);
    assert.ok(second !== null);
    assert.equal(second.transfer, "linear");
    assert.equal(second.rgba8[0], 1);
    assert.equal(second.rgba8[15], 255);
  });

  test("decodes single-frame sequence P6 bytes with transfer, 16-bit scaling, clamping, truncation and trailing findings", (): void => {
    // Clean 1x2 BT.709 frame.
    const clean: AutoMovieIngestFootage.IFrame =
      AutoMovieIngestFootage.decodePpmFrame(
        makeP6Frame("P6 1 2 255\n", [12, 34, 56, 78, 90, 210]),
        { ...OPTIONS, transfer: "bt709" },
      );
    assert.equal(clean.width, 1);
    assert.equal(clean.height, 2);
    assert.equal(clean.transfer, "bt709");
    assert.equal(clean.findings, undefined);
    assert.deepEqual(
      clean.rgba8,
      Uint8Array.of(12, 34, 56, 255, 78, 90, 210, 255),
    );

    // 16-bit big-endian maxval 511 with one over-maxval sample (600 -> 511 -> 255) and trailing bytes.
    // 256 in big-endian is [1, 0], 511 is [1, 255], 600 is [2, 88].
    const wide: AutoMovieIngestFootage.IFrame =
      AutoMovieIngestFootage.decodePpmFrame(
        makeP6Frame("P6 1 1 511\n", [1, 0, 1, 255, 2, 88, 99, 100]),
        OPTIONS,
      );
    assert.deepEqual(wide.rgba8, Uint8Array.of(128, 255, 255, 255));
    assert.deepEqual(
      (wide.findings ?? []).map(({ path }): string => path),
      ["byte 17", "raster", "maxval"],
    );
    assert.match(wide.findings![0]!.reason, /openPpm/u);

    // Truncated raster pads missing samples with 0 while keeping alpha 255 and reporting the fault.
    const short: AutoMovieIngestFootage.IFrame =
      AutoMovieIngestFootage.decodePpmFrame(
        makeP6Frame("P6 2 1 255\n", [10, 20, 30, 40]),
        OPTIONS,
      );
    assert.deepEqual(short.rgba8, Uint8Array.of(10, 20, 30, 255, 40, 0, 0, 255));
    assert.deepEqual(
      (short.findings ?? []).map(({ path }): string => path),
      ["raster"],
    );
  });

  test("refuses unreadable headers and invalid or exceeded budgets before reading raster bytes", (): void => {
    const validFrame: Uint8Array = makeP6Frame("P6 4 4 255\n", new Array<number>(48).fill(7));
    const tracked = trackPixelReads(validFrame, [
      { rasterStart: 11, rasterEnd: validFrame.length },
    ]);

    assert.throws(
      (): unknown =>
        AutoMovieIngestFootage.openPpm(tracked.proxy, {
          ...OPTIONS,
          maxPixels: 8,
        }),
      /maxPixels/u,
    );
    assert.equal(tracked.pixelReads(), 0);

    assert.throws(
      (): unknown =>
        AutoMovieIngestFootage.openPpm(tracked.proxy, {
          ...OPTIONS,
          maxHeaderBytes: 4,
        }),
      /maxHeaderBytes/u,
    );
    assert.equal(tracked.pixelReads(), 0);

    assert.throws(
      (): unknown =>
        AutoMovieIngestFootage.openPpm(validFrame, {
          ...OPTIONS,
          maxFrames: 0,
        }),
      /maxFrames/u,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestFootage.decodePpmFrame(validFrame, {
          ...OPTIONS,
          maxPixels: 0,
        }),
      /positive pixel and header budgets/u,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestFootage.decodePpmFrame(
          new TextEncoder().encode("P5 1 1 255\n0"),
          OPTIONS,
        ),
      /No raw P6 image/u,
    );
    assert.throws(
      (): unknown =>
        AutoMovieIngestFootage.decodePpmFrame(
          new TextEncoder().encode("P6 1 1 0\n"),
          OPTIONS,
        ),
      /maxval/u,
    );
  });
});
