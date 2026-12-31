import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import type { IDeliveryProfileFinding } from "../delivery/IDeliveryProfileFinding";
import { prepareMp4File } from "../delivery/mp4/prepareMp4File";
import { writeMp4Box } from "../test/mp4/writeMp4Box";
import { writeMp4Movie } from "../test/mp4/writeMp4Movie";
import { writeMp4Track } from "../test/mp4/writeMp4Track";
import { writeMp4Words } from "../test/mp4/writeMp4Words";
import { auditAlphaSamples } from "./auditAlphaSamples";
import { digestAlphaFile } from "./digestAlphaFile";

/** Three frames of distinct sizes, so a misplaced sample changes its hash. */
const FRAMES: readonly Buffer[] = [
  Buffer.from("frame zero"),
  Buffer.from("frame one!!"),
  Buffer.from("frame two..."),
];

describe("auditAlphaSamples", () => {
  test("accepts samples whose bytes are the streamed frames, in one chunk or one chunk each", async () => {
    for (const layout of [oneChunk(false), chunkEach(false), chunkEach(true)])
      await withMovie(layout, FRAMES, async (props): Promise<void> => {
        assert.deepEqual(await auditAlphaSamples(props), []);
      });
  });

  test("compares the samples that one reading of the file digested with it", async () => {
    // The middle frame is longer than a chunk of the stream, 65,536 bytes.
    const frames: Buffer[] = [Buffer.from("small"), Buffer.alloc(200_000, 7), Buffer.from("last")];
    for (const layout of [oneChunk(false), chunkEach(true)])
      await withMovie(layout, frames, async (props): Promise<void> => {
        const { sha256: whole, samples } = await digestAlphaFile(props.path, prepareMp4File(props.path));
        assert.equal(whole, sha256(await fs.readFile(props.path)));
        assert.deepEqual(samples, frames.map(sha256));
        const audited = { path: "absent.mov", boxes: prepareMp4File(props.path), samples };
        assert.deepEqual(await auditAlphaSamples({ ...audited, digests: props.digests }), []);
        const digests: string[] = [props.digests[0]!, props.digests[0]!, props.digests[0]!];
        assert.deepEqual((await auditAlphaSamples({ ...audited, digests })).map(({ field }) => field), ["sample[1].sha256"]);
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
      const digests: string[] = [
        props.digests[0]!,
        sha256(Buffer.from("frame ONE!!")),
        sha256(Buffer.from("frame TWO...")),
      ];
      const findings: IDeliveryProfileFinding[] = await auditAlphaSamples({
        ...props,
        digests,
      });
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
      assert.deepEqual(await auditAlphaSamples({ ...props, digests: props.digests.slice(0, 2) }), [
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
  run: (props: { path: string; digests: string[] }) => Promise<void>,
): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-alpha-"));
  try {
    const movie: string = path.join(root, "film.mov");
    await fs.writeFile(movie, writeMovie(layout, frames));
    await run({ path: movie, digests: frames.map(sha256) });
  } finally {
    await fs.rm(root, { recursive: true });
  }
}

/** A `ftyp`, an `mdat` of the chunks, then a `moov` that locates them. */
function writeMovie(layout: IMovieLayout, frames: readonly Buffer[]): Buffer {
  const fileType: Buffer = writeMp4Box("ftyp", Buffer.from("qt  "));
  const data: Buffer[] = layout.chunks.map((chunk: readonly number[]): Buffer =>
    Buffer.concat(chunk.map((index: number): Buffer => frames[index]!)),
  );
  const offsets: number[] = [];
  let at: number = fileType.length + 8;
  for (const chunk of data) {
    offsets.push(at);
    at += chunk.length;
  }
  const media: Buffer = writeMp4Box("mdat", Buffer.concat(data));
  const count: number = frames.length;
  const sizes: Buffer = layout.sharedSize
    ? writeMp4Words(0, frames[0]!.length, count)
    : writeMp4Words(0, 0, count, ...frames.map((frame: Buffer): number => frame.length));
  const runs: Buffer = writeMp4Words(
    0,
    layout.runs.length,
    ...layout.runs.flatMap(([first, perChunk]: readonly [number, number]): number[] => [first, perChunk, 1]),
  );
  const chunkOffsets: Buffer[] = layout.noOffsets === true
    ? []
    : layout.wide
      ? [
          writeMp4Box(
            "co64",
            Buffer.concat([
              writeMp4Words(0, offsets.length),
              ...offsets.map((offset: number): Buffer => {
                const wide: Buffer = Buffer.alloc(8);
                wide.writeBigUInt64BE(BigInt(offset));
                return wide;
              }),
            ]),
          ),
        ]
      : [writeMp4Box("stco", writeMp4Words(0, offsets.length, ...offsets))];
  const tracks: Buffer[] = Array.from({ length: layout.videoTracks ?? 1 }, (): Buffer =>
    writeMp4Track({
      handler: "vide",
      timescale: 24,
      times: [[count, 1]],
      table: [writeMp4Box("stsz", sizes), writeMp4Box("stsc", runs), ...chunkOffsets],
    }),
  );
  if (layout.audio === true)
    tracks.push(writeMp4Track({ handler: "soun", timescale: 48_000, times: [[1, 1024]] }));
  return Buffer.concat([fileType, media, writeMp4Box("moov", writeMp4Movie(24, ...tracks))]);
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
