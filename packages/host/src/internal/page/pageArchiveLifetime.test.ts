import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { createPageArchiveTrimmer } from "./createPageArchiveTrimmer";
import { releasePageArchiveHolds } from "./releasePageArchiveHolds";

const limit = { maximumBytes: 100, maximumDays: 30 };

describe("page archive lifetime", (): void => {
  test("shares a queued listing and accounts separately for writes during it", async () => {
    let release!: () => void;
    const blocked: Promise<void> = new Promise((resolve) => {
      release = resolve;
    });
    let calls: number = 0;
    const trimmer = createPageArchiveTrimmer(".", limit, async () => {
      if (++calls === 1) await blocked;
      return { kept: 8 };
    });
    const first = Array.from({ length: 8 }, () => trimmer.stored(1));
    await Promise.resolve();
    assert.equal(calls, 1);
    const second = trimmer.stored(1);
    assert.notEqual(first[0], second);
    assert.equal(trimmer.close(), second);
    release();
    await Promise.all([...first, second]);
    assert.equal(calls, 2);
    await trimmer.stored(91);
    await trimmer.stored(1);
    assert.equal(calls, 2);
    await trimmer.stored(1);
    assert.equal(calls, 3);
    await trimmer.stored(1);
    await Promise.all([trimmer.close(), trimmer.close()]);
    assert.equal(calls, 4);
  });

  test("reports a failed trim and retries at the next write", async () => {
    const told = vi.spyOn(console, "error").mockImplementation((): void => undefined);
    try {
      let calls: number = 0;
      const trimmer = createPageArchiveTrimmer(".", limit, async () => {
        if (++calls === 1) throw new Error("Unavailable");
        return { kept: 3 };
      });
      await Promise.all([trimmer.stored(1), trimmer.stored(1)]);
      assert.equal(told.mock.calls.length, 1);
      await trimmer.stored(1);
      await trimmer.close();
      assert.equal(calls, 2);
    } finally {
      told.mockRestore();
    }
  });

  test("releases the record after all touches even when one failed", async () => {
    const held = new Map(["first", "last"].map((name) => [name, Promise.resolve()] as const));
    const events: string[] = [];
    const error: Error = new Error("Touch failed");
    await assert.rejects(releasePageArchiveHolds(held, async (file) => {
      events.push(file);
      if (file === "first") throw error;
    }, async () => {
      events.push("remove");
    }), error);
    assert.deepEqual(events, ["first", "last", "remove"]);
    assert.equal(held.size, 0);
  });
});
