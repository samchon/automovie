import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { createStableFileReader } from "./createStableFileReader";

describe("createStableFileReader", () => {
  test("reads an unchanged file once, and a replaced one again", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "record.json");
      const reads: string[] = [];
      const read: (file: string) => Promise<string> = createStableFileReader(
        async (name: string): Promise<string> => {
          const text: string = await fs.readFile(name, "utf8");
          reads.push(text);
          return text;
        },
      );
      await assert.rejects(read(file), { code: "ENOENT" });
      await fs.writeFile(file, "first");
      assert.deepEqual([await read(file), await read(file)], ["first", "first"]);
      assert.deepEqual(reads, ["first"]);
      // Another file of the same size and modification time.
      const { atime, mtime } = await fs.stat(file);
      await fs.writeFile(path.join(root, "next.json"), "other");
      await fs.utimes(path.join(root, "next.json"), atime, mtime);
      await fs.rename(path.join(root, "next.json"), file);
      assert.deepEqual([await read(file), await read(file)], ["other", "other"]);
      assert.deepEqual(reads, ["first", "other"]);
    });
  });

  test("keeps nothing of a file that changed while it was read, or refuses it", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "record.json");
      await fs.writeFile(file, "first");
      let reads: number = 0;
      const replaceOnce = async (name: string): Promise<string> => {
        const text: string = await fs.readFile(name, "utf8");
        if (++reads === 1) await fs.writeFile(name, "longer text");
        return text;
      };
      const read: (file: string) => Promise<string> =
        createStableFileReader(replaceOnce);
      assert.deepEqual([await read(file), await read(file)], ["first", "longer text"]);
      reads = 0;
      await fs.writeFile(file, "first");
      await assert.rejects(
        createStableFileReader(
          replaceOnce,
          (name: string): Error => new Error(`Changed: ${path.basename(name)}`),
        )(file),
        { message: "Changed: record.json" },
      );
    });
  });
});

describe("createStableFileReader inspection", () => {
  test("shows each status to the inspector, whose refusal reads nothing", async (): Promise<void> => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "record.json");
      await fs.writeFile(file, "first");
      const sizes: bigint[] = [];
      let reads: number = 0;
      const read: (file: string) => Promise<number> = createStableFileReader(
        async (): Promise<number> => ++reads,
        undefined,
        (name, info): void => {
          assert.equal(name, file);
          sizes.push(info.size);
          if (info.size === 0n) throw new Error("Refused an empty file");
        },
      );
      assert.equal(await read(file), 1);
      await fs.writeFile(file, "");
      await assert.rejects(read(file), { message: "Refused an empty file" });
      assert.equal(reads, 1);
      assert.deepEqual(sizes, [5n, 0n]);
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-stable-file-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
