import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { releaseRenderOutput } from "./releaseRenderOutput";
import { reserveRenderOutput } from "./reserveRenderOutput";

describe("reserveRenderOutput", () => {
  test("claims a free output with this process's ticket and releases only that ticket", async () => {
    await withRoot(async (root: string, reservation: string): Promise<void> => {
      const staging: string = await fs.mkdtemp(path.join(root, ".render-"));
      const ticket: string = await reserveRenderOutput(staging, reservation, "out");
      assert.equal(ticket, `owner-${process.pid}-${path.basename(staging)}`);
      assert.deepEqual(await fs.readdir(reservation), [ticket]);
      await releaseRenderOutput(reservation, ticket);
      await assert.rejects(fs.access(reservation));
    });
  });

  test("reclaims an empty reservation an interrupted render left behind", async () => {
    await withRoot(async (root: string, reservation: string): Promise<void> => {
      await fs.mkdir(reservation);
      const staging: string = await fs.mkdtemp(path.join(root, ".render-"));
      const ticket: string = await reserveRenderOutput(staging, reservation, "out");
      assert.deepEqual(await fs.readdir(reservation), [ticket]);
    });
  });

  test("stops with the cause when the output's folder cannot be claimed", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const staging: string = await fs.mkdtemp(path.join(root, ".render-"));
      const missing: string = path.join(root, "missing", ".render-publish");
      await assert.rejects(
        reserveRenderOutput(staging, missing, "out", 0),
        /Could not reserve out within 0 ms: ENOENT/u,
      );
    });
  });

  test("refuses a reservation held by a live process and leaves its ticket in place", async () => {
    await withRoot(async (root: string, reservation: string): Promise<void> => {
      await fs.mkdir(reservation);
      const live: string = `owner-${process.pid}-.render-live`;
      await fs.writeFile(path.join(reservation, live), "");
      const staging: string = await fs.mkdtemp(path.join(root, ".render-"));
      await assert.rejects(reserveRenderOutput(staging, reservation, "out"), /Another render has reserved out/u);
      assert.deepEqual(await fs.readdir(reservation), [live]);
      // Releasing without a ticket keeps another owner's reservation.
      await releaseRenderOutput(reservation, undefined);
      assert.deepEqual(await fs.readdir(reservation), [live]);
    });
  });
});

async function withRoot(run: (root: string, reservation: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-reserve-"));
  try {
    await run(root, path.join(root, ".render-publish"));
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
