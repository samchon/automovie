import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IDeliveryProfileFinding } from "../delivery/IDeliveryProfileFinding";
import { auditAlphaSamples } from "./auditAlphaSamples";

/** Three frames of distinct sizes, so a misplaced sample changes its hash. */
const FRAMES: readonly Buffer[] = [
  Buffer.from("frame zero"),
  Buffer.from("frame one!!"),
  Buffer.from("frame two..."),
];

describe("auditAlphaSamples", () => {
  test("accepts samples whose bytes are the frame files, in one chunk or one chunk each", async () => {
    for (const layout of [oneChunk(false), chunkEach(false), chunkEach(true)])
      await withMovie(layout, FRAMES, async (props): Promise<void> => {
        assert.deepEqual(await auditAlphaSamples(props), []);
      });
  });

  test("accepts samples whose bytes match precomputed SHA-256 digests without reading frame files", async () => {
    await withMovie(oneChunk(false), FRAMES, async ({ path: moviePath }): Promise<void> => {
      const digests: string[] = FRAMES.map(sha256);
      assert.deepEqual(await auditAlphaSamples({ path: moviePath, digests }), []);
      const altered: string[] = [digests[0]!, sha256(Buffer.from("different")), digests[2]!];
      assert.deepEqual(await auditAlphaSamples({ path: moviePath, digests: altered }), [
        {
          media: "video",
          field: "sample[1].sha256",
          expected: altered[1]!,
          observed: digests[1]!,
        },
      ]);
    });
  });

  test("applies each sample-to-chunk run until the next run's first chunk", async () => {
    // Chunk 1 holds two samples and chunk 2 one: runs (1, 2) and (2, 1).
    const layout: IMovieLayout = {
      chunks: [[0, 1], [2]],
      runs: [[1, 2], [2, 1]],
      wide: false,
      sharedSize: false,
    };
    await withMovie(layout, FRAMES, async (props): Promise<void> => {
      assert.deepEqual(await auditAlphaSamples(props), []);
    });
  });

  test("reads one shared sample size for equal frames", async () => {
    const equal: Buffer[] = [Buffer.from("aaaa"), Buffer.from("bbbb")];
    const layout: IMovieLayout = { chunks: [[0, 1]], runs: [[1, 2]], wide: false, sharedSize: true };
    await withMovie(layout, equal, async (props): Promise<void> => {
      assert.deepEqual(await auditAlphaSamples(props), []);
    });
  });

  test("names the first sample whose bytes differ and stops there", async () => {
    await withMovie(oneChunk(false), FRAMES, async (props): Promise<void> => {
      await fs.writeFile(props.frames[1]!, "frame ONE!!");
      await fs.writeFile(props.frames[2]!, "frame TWO...");
      const findings: IDeliveryProfileFinding[] = await auditAlphaSamples(props);
      assert.deepEqual(findings, [
        {
          media: "video",
          field: "sample[1].sha256",
          expected: sha256(Buffer.from("frame ONE!!")),
          observed: sha256(FRAMES[1]!),
        },
      ]);
    });
  });

  test("reports an audio track and a sample count other than the frames'", async () => {
    await withMovie({ ...oneChunk(false), audio: true }, FRAMES, async (props): Promise<void> => {
      assert.deepEqual(await auditAlphaSamples({ ...props, frames: props.frames.slice(0, 2) }), [
        { media: "audio", field: "track", expected: "absent", observed: "present" },
        { media: "video", field: "sampleCount", expected: "2", observed: "3" },
      ]);
    });
  });

  test("reports an unreadable sample table as a probe finding", async () => {
    const cases: readonly [IMovieLayout, RegExp][] = [
      [{ ...oneChunk(false), noOffsets: true }, /missing stco or co64/u],
      [{ chunks: [[0, 1, 2]], runs: [[1, 2]], wide: false, sharedSize: false }, /places 2 of 3 samples/u],
      [{ ...oneChunk(false), videoTracks: 0 }, /0 video tracks/u],
    ];
    for (const [layout, reason] of cases)
      await withMovie(layout, FRAMES, async (props): Promise<void> => {
        const [finding, ...rest]: IDeliveryProfileFinding[] = await auditAlphaSamples(props);
        assert.deepEqual(rest, []);
        assert.equal(finding?.field, "probe");
        assert.match(finding.observed, reason);
      });
  });
});

interface IMovieLayout {
  /** Frame indices per chunk, written back to back in the media data. */
  chunks: readonly (readonly number[])[];
  /** Sample-to-chunk runs as [first chunk (1-based), samples per chunk]. */
  runs: readonly (readonly [number, number])[];
  /** Whether chunk offsets are 64-bit (`co64`). */
  wide: boolean;
  /** Whether `stsz` stores one shared size. */
  sharedSize: boolean;
  audio?: boolean;
  noOffsets?: boolean;
  videoTracks?: number;
}

function oneChunk(wide: boolean): IMovieLayout {
  return { chunks: [[0, 1, 2]], runs: [[1, 3]], wide, sharedSize: false };
}

function chunkEach(wide: boolean): IMovieLayout {
  return { chunks: [[0], [1], [2]], runs: [[1, 1]], wide, sharedSize: false };
}

async function withMovie(
  layout: IMovieLayout,
  frames: readonly Buffer[],
  run: (props: { path: string; frames: string[] }) => Promise<void>,
): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-alpha-"));
  try {
    const files: string[] = [];
    for (const [index, frame] of frames.entries()) {
      const file: string = path.join(root, `frame_${index}.png`);
      await fs.writeFile(file, frame);
      files.push(file);
    }
    const movie: string = path.join(root, "film.mov");
    await fs.writeFile(movie, writeMovie(layout, frames));
    await run({ path: movie, frames: files });
  } finally {
    await fs.rm(root, { recursive: true });
  }
}

/** A `ftyp`, an `mdat` of the chunks, then a `moov` that locates them. */
function writeMovie(layout: IMovieLayout, frames: readonly Buffer[]): Buffer {
  const fileType: Buffer = boxed("ftyp", Buffer.from("qt  "));
  const data: Buffer[] = layout.chunks.map((chunk: readonly number[]): Buffer =>
    Buffer.concat(chunk.map((index: number): Buffer => frames[index]!)),
  );
  const offsets: number[] = [];
  let at: number = fileType.length + 8;
  for (const chunk of data) {
    offsets.push(at);
    at += chunk.length;
  }
  const media: Buffer = boxed("mdat", Buffer.concat(data));
  const count: number = frames.length;
  const sizes: Buffer = layout.sharedSize
    ? words(0, frames[0]!.length, count)
    : words(0, 0, count, ...frames.map((frame: Buffer): number => frame.length));
  const runs: Buffer = words(
    0,
    layout.runs.length,
    ...layout.runs.flatMap(([first, perChunk]: readonly [number, number]): number[] => [first, perChunk, 1]),
  );
  const chunkOffsets: Buffer[] = layout.noOffsets
    ? []
    : layout.wide
      ? [
          boxed(
            "co64",
            Buffer.concat([
              words(0, offsets.length),
              ...offsets.map((offset: number): Buffer => {
                const wide: Buffer = Buffer.alloc(8);
                wide.writeBigUInt64BE(BigInt(offset));
                return wide;
              }),
            ]),
          ),
        ]
      : [boxed("stco", words(0, offsets.length, ...offsets))];
  const table: Buffer = boxed(
    "stbl",
    Buffer.concat([boxed("stsz", sizes), boxed("stsc", runs), ...chunkOffsets]),
  );
  const tracks: Buffer[] = Array.from({ length: layout.videoTracks ?? 1 }, (): Buffer => track("vide", table));
  if (layout.audio === true) tracks.push(track("soun", boxed("stbl", Buffer.alloc(0))));
  return Buffer.concat([fileType, media, boxed("moov", Buffer.concat(tracks))]);
}

function track(handler: string, table: Buffer): Buffer {
  const hdlr: Buffer = Buffer.alloc(12);
  hdlr.write(handler, 8, "latin1");
  return boxed(
    "trak",
    boxed("mdia", Buffer.concat([boxed("hdlr", hdlr), boxed("minf", table)])),
  );
}

function words(...values: number[]): Buffer {
  const bytes: Buffer = Buffer.alloc(values.length * 4);
  for (const [index, value] of values.entries()) bytes.writeUInt32BE(value, index * 4);
  return bytes;
}

function boxed(type: string, bytes: Buffer): Buffer {
  const header: Buffer = Buffer.alloc(8);
  header.writeUInt32BE(header.length + bytes.length, 0);
  header.write(type, 4, "ascii");
  return Buffer.concat([header, bytes]);
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
