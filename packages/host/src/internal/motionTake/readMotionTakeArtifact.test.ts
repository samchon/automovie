import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieMotionTake } from "@automovie/interface";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, test } from "vitest";

import { readMotionTakeArtifact } from "./readMotionTakeArtifact";

let compiler: AutoMovieCompiler;
beforeEach((): void => { compiler = new AutoMovieCompiler(); });
afterEach((): void => compiler.close());

const TAKE: IAutoMovieMotionTake = {
  version: 1,
  production: "rain",
  take: "take-1",
  source: { module: "src/take.ts", export: "createMotionTakeSource" },
  replay: "authored",
  anchor: { sequence: "film", entry: 1, shot: "B", outputSeconds: 3, sourceSeconds: 1, side: "after" },
  provenance: {
    files: [{ path: "src/take.ts", sha256: "0".repeat(64) }],
    providers: [{ id: "npm:@automovie/compiler", version: "1.0.0" }],
    seeds: [],
  },
};

describe("readMotionTakeArtifact", () => {
  test("admits a take and digests the exact bytes it read", async () => {
    await withRoot(async (root: string): Promise<void> => {
      // Formatting is not normalized: the digest covers the file as written.
      const text: string = JSON.stringify(TAKE, null, 2) + "\n";
      await fs.mkdir(path.join(root, "takes"));
      await fs.writeFile(path.join(root, "takes", "take.json"), text);
      assert.deepEqual(await readMotionTakeArtifact(root, "takes/take.json", compiler.film), {
        take: TAKE,
        bytes: Buffer.from(text),
        sha256: createHash("sha256").update(text).digest("hex"),
      });
    });
  });

  test("refuses malformed JSON with the reference", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "take.json"), "{");
      await assert.rejects(readMotionTakeArtifact(root, "take.json", compiler.film), {
        message: /take\.json: .*JSON/iu,
      });
    });
  });

  test("refuses a take the schema gate rejects", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "take.json"), JSON.stringify({ ...TAKE, version: 2 }));
      await assert.rejects(readMotionTakeArtifact(root, "take.json", compiler.film), {
        message: /take\.json: .*version/iu,
      });
    });
  });

  test("refuses a reference outside the production", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const outside: string = `${root}-take.json`;
      await fs.writeFile(outside, JSON.stringify(TAKE));
      try {
        const reference: string = `../${path.basename(outside)}`;
        await assert.rejects(readMotionTakeArtifact(root, reference, compiler.film), {
          message: `Motion take path escapes the production: ${reference}`,
        });
      } finally {
        await fs.rm(outside);
      }
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-read-")));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
