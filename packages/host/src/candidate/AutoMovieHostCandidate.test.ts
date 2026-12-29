import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { AutoMovieHostCandidate } from "./AutoMovieHostCandidate";

describe("AutoMovieHostCandidate.run", () => {
  test("checks the record before opening an ineligible source", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-candidate-source-"));
    try {
      await assert.rejects(AutoMovieHostCandidate.run({
        root,
        operation: {
          type: "present", output: "bridge", source: { type: "file", file: "missing.txt" },
          at: "2026-03-01T09:00:00Z", observed: { mode: "reading", scope: "page" },
          decision: "Reviewed", unresolved: [], cost: null,
        },
      }), /Open the candidate record of bridge at intake first/u);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("refuses path-escape and unsafe output names without writing outside records", async () => {
    const outer: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-candidate-escape-"),
    );
    const root: string = path.join(outer, "production");
    await fs.mkdir(root, { recursive: true });
    try {
      for (const output of [
        "../escape",
        "../../escape",
        "nested/name",
        "..\\escape",
        ".hidden",
        "con",
        "",
      ]) {
        await assert.rejects(
          AutoMovieHostCandidate.run({
            root,
            operation: {
              type: "change",
              output,
              change: {
                type: "open",
                commission: "direct-film",
                production: "independent",
                at: "2026-03-01T09:00:00Z",
              },
            },
          }),
        );
      }
      await assert.rejects(fs.access(path.join(outer, "escape.candidate.json")));
      await assert.rejects(fs.access(path.join(root, "escape.candidate.json")));
    } finally {
      await fs.rm(outer, { recursive: true, force: true });
    }
  });

  test("an interruption before the commit writes no record and leaves neither staging nor lease", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-candidate-interrupted-"),
    );
    try {
      const reason: Error = new Error("Interrupted by SIGINT.");
      await assert.rejects(
        AutoMovieHostCandidate.run({
          root,
          signal: AbortSignal.abort(reason),
          operation: {
            type: "change",
            output: "scene-one",
            change: {
              type: "open",
              commission: "direct-film",
              production: "independent",
              at: "2026-03-01T09:00:00Z",
            },
          },
        }),
        (error: unknown): boolean => error === reason,
      );
      assert.deepEqual(
        await fs.readdir(path.join(root, "docs", "acceptance")),
        [],
      );
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  test("writes atomically under a process lease and refuses concurrent modification by a live owner", async () => {
    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-candidate-lease-"),
    );
    try {
      const receipt = await AutoMovieHostCandidate.run({
        root,
        operation: {
          type: "change",
          output: "scene-one",
          change: {
            type: "open",
            commission: "direct-film",
            production: "independent",
            at: "2026-03-01T09:00:00Z",
          },
        },
      });
      assert.deepEqual(receipt, {
        record: "docs/acceptance/scene-one.candidate.json",
        outcome: "no-candidate",
      });
      const recordsDir: string = path.join(root, "docs", "acceptance");
      const entries: string[] = await fs.readdir(recordsDir);
      assert.deepEqual(entries, ["scene-one.candidate.json"]);

      // Simulate another live process holding the candidate record lock.
      const lockDir: string = path.join(
        recordsDir,
        ".scene-one.candidate.json.lock",
      );
      await fs.mkdir(lockDir);
      await fs.writeFile(
        path.join(lockDir, `owner-${process.pid}-.candidate-live`),
        "",
      );
      await assert.rejects(
        AutoMovieHostCandidate.run({
          root,
          operation: {
            type: "change",
            output: "scene-one",
            change: {
              type: "complete",
              at: "2026-03-01T10:00:00Z",
            },
          },
        }),
        { code: "AUTOMOVIE_RESERVED" },
      );
      // Clean up the simulated lock and confirm the record stayed intact.
      await fs.rm(lockDir, { recursive: true, force: true });
      const stored = JSON.parse(
        await fs.readFile(path.join(recordsDir, "scene-one.candidate.json"), "utf8"),
      ) as { reviewedAt: string | null };
      assert.equal(stored.reviewedAt, null);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
