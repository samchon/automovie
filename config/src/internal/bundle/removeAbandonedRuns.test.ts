import assert from "node:assert/strict";
import * as path from "node:path";
import { test, vi } from "vitest";

import { removeAbandonedRuns } from "./removeAbandonedRuns.ts";

const { entries, removed } = vi.hoisted(() => ({
  entries: [] as { name: string; isDirectory(): boolean }[],
  removed: [] as string[],
}));

vi.mock("node:fs", () => ({
  existsSync: () => true,
  promises: {
    readdir: async (_folder: string, options?: { withFileTypes?: boolean }) =>
      options?.withFileTypes ? entries : entries.map(({ name }) => name),
  },
  rmSync: (folder: string) => removed.push(folder),
}));

test("only an abandoned run directory with a complete owner name can be removed", async () => {
  const folder = path.resolve("simulated-run-cache");
  const probe = vi.spyOn(process, "kill").mockImplementation((pid, signal) => {
    assert.equal(signal, 0);
    if (pid === 31) return true;
    throw Object.assign(new Error("process check"), { code: pid === 62 ? "EPERM" : "ESRCH" });
  });
  try {
    for (const size of [8, 16]) {
      entries.length = 0;
      removed.length = 0;
      probe.mockClear();
      const abandoned: string[] = [];
      for (let i = 0; i < size; ++i) {
        const suffix = String(i).padStart(6, "a");
        for (const pid of [31, 62, 93]) {
          const name = `bundle-${pid}-${suffix}`;
          entries.push({ name, isDirectory: () => true });
          if (pid === 93) abandoned.push(path.join(folder, name));
        }
      }
      for (const name of [
        "bundle-94-", "bundle-94-user-data", "bundle-94-aaaaaa.old",
        "bundle-0-ABCdef", "bundle-094-ABCdef", "other-94-ABCdef",
      ]) entries.push({ name, isDirectory: () => true });
      entries.push({ name: "bundle-94-bbCC00", isDirectory: () => false });
      await removeAbandonedRuns(folder);
      assert.deepEqual(removed, abandoned);
      assert.deepEqual(probe.mock.calls, [[31, 0], [62, 0], [93, 0]]);
    }
  } finally {
    probe.mockRestore();
  }
});
