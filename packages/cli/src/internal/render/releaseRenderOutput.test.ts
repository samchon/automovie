import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { releaseRenderOutput } from "./releaseRenderOutput";

describe("releaseRenderOutput", () => {
  test("removes its own ticket and then the empty reservation", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const reservation: string = path.join(root, "reserved");
      await fs.mkdir(reservation);
      await fs.writeFile(path.join(reservation, "100.ticket"), "");
      await releaseRenderOutput(reservation, "100.ticket");
      await assert.rejects(fs.stat(reservation), { code: "ENOENT" });
    });
  });

  test("leaves a later invocation's ticket and its reservation in place", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const reservation: string = path.join(root, "reserved");
      await fs.mkdir(reservation);
      await fs.writeFile(path.join(reservation, "100.ticket"), "");
      await fs.writeFile(path.join(reservation, "200.ticket"), "");
      await releaseRenderOutput(reservation, "100.ticket");
      assert.deepEqual(await fs.readdir(reservation), ["200.ticket"]);
      await releaseRenderOutput(reservation, undefined);
      assert.deepEqual(await fs.readdir(reservation), ["200.ticket"]);
    });
  });

  test("tolerates an already removed ticket and reservation", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const reservation: string = path.join(root, "reserved");
      await fs.mkdir(reservation);
      await releaseRenderOutput(reservation, "gone.ticket");
      await assert.rejects(fs.stat(reservation), { code: "ENOENT" });
      await releaseRenderOutput(reservation, "gone.ticket");
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-release-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
