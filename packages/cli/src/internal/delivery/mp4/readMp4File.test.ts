import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import type { IMp4File } from "./IMp4File";
import { readMp4File } from "./readMp4File";

describe("readMp4File", () => {
  test("returns the ftyp and moov payloads and skips every other top-level box", async () => {
    await withFile(
      Buffer.concat([
        boxed("ftyp", Buffer.from("isom")),
        boxed("mdat", Buffer.alloc(32, 0xaa)),
        boxed("moov", Buffer.from("movie")),
        boxed("free", Buffer.alloc(3)),
      ]),
      async (file: string): Promise<void> => {
        const read: IMp4File = await readMp4File(file);
        assert.equal(read.fileType?.toString("latin1"), "isom");
        assert.equal(read.movie?.toString("latin1"), "movie");
      },
    );
  });

  test("reports an absent box as undefined and ignores a trailing fragment shorter than a header", async () => {
    await withFile(
      Buffer.concat([boxed("mdat", Buffer.alloc(4)), Buffer.from("tail")]),
      async (file: string): Promise<void> => {
        assert.deepEqual(await readMp4File(file), {
          fileType: undefined,
          movie: undefined,
        });
      },
    );
  });

  test("reads a 64-bit sized box from its extended header", async () => {
    const payload: Buffer = Buffer.from("wide");
    const header: Buffer = Buffer.alloc(16);
    header.writeUInt32BE(1, 0);
    header.write("moov", 4, "ascii");
    header.writeBigUInt64BE(BigInt(16 + payload.length), 8);
    await withFile(Buffer.concat([header, payload]), async (file: string): Promise<void> => {
      assert.equal((await readMp4File(file)).movie?.toString("latin1"), "wide");
    });
  });

  test("refuses a box that overruns the file", async () => {
    const truncated: Buffer = boxed("moov", Buffer.alloc(16)).subarray(0, 20);
    await withFile(truncated, async (file: string): Promise<void> => {
      await assert.rejects(readMp4File(file), /moov box overruns/u);
    });
  });
});

async function withFile(
  bytes: Buffer,
  run: (file: string) => Promise<void>,
): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-mp4-"));
  try {
    const file: string = path.join(root, "probe.mp4");
    await fs.writeFile(file, bytes);
    await run(file);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}

function boxed(type: string, bytes: Buffer): Buffer {
  const header: Buffer = Buffer.alloc(8);
  header.writeUInt32BE(header.length + bytes.length, 0);
  header.write(type, 4, "ascii");
  return Buffer.concat([header, bytes]);
}
