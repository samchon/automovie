import assert from "node:assert/strict";
import * as fs from "node:fs";
import fsPromises from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { test, vi } from "vitest";

import { createMotionTrackPlugin } from "./createMotionTrackPlugin";

test("resolves the production folder once for modules loaded together, and again after a failure", async (): Promise<void> => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-motion-plugin-"));
  const realpath = fsPromises.realpath;
  try {
    fs.writeFileSync(path.join(root, "package.json"), "{}");
    const files: string[] = ["a.ts", "b.ts", "c.ts", "d.ts"].map((name) => path.join(root, name));
    for (const file of files) fs.writeFileSync(file, "export const still = 1;\n");

    let failing: boolean = true;
    let resolutions: number = 0;
    vi.spyOn(fsPromises, "realpath").mockImplementation((async (target: string) => {
      if (target === path.resolve(root)) {
        ++resolutions;
        if (failing) throw new Error("The folder could not be resolved");
      }
      return realpath(target);
    }) as typeof fsPromises.realpath);
    syncBuiltinESMExports();

    const plugin = createMotionTrackPlugin(root, 1, async () => "sdk");
    const load = (file: string): Promise<string | null> =>
      (plugin.load as (id: string) => Promise<string | null>)(file);
    await assert.rejects(load(files[0]!), /could not be resolved/u);
    failing = false;
    resolutions = 0;
    // None asks for preparation, so each is left to the server.
    assert.deepEqual(await Promise.all(files.map(load)), [null, null, null, null]);
    assert.equal(resolutions, 1);
    await (plugin.closeBundle as () => Promise<void>)();
  } finally {
    vi.restoreAllMocks();
    syncBuiltinESMExports();
    fs.rmSync(root, { recursive: true, force: true });
  }
});
