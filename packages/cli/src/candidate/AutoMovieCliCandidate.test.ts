import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { AutoMovieCliCandidate } from "./AutoMovieCliCandidate";
import type { IAutoMovieCliCandidateRecord } from "./IAutoMovieCliCandidateRecord";

describe("AutoMovieCliCandidate", () => {
  test("delegates the ledger steps, outcome, rate and command to their internal owners", async () => {
    const opened: IAutoMovieCliCandidateRecord = AutoMovieCliCandidate.update(
      "first",
      null,
      {
        type: "open",
        commission: "motion-hint",
        production: "independent",
        at: "2026-03-01T09:00:00Z",
      },
    );
    assert.equal(opened.candidate, null);
    assert.equal(AutoMovieCliCandidate.outcome(opened), "no-candidate");
    assert.equal(AutoMovieCliCandidate.rate([opened])[0]?.records, 1);

    const root: string = await fs.mkdtemp(
      path.join(os.tmpdir(), "automovie-candidate-facade-"),
    );
    try {
      assert.deepEqual(
        JSON.parse(
          await AutoMovieCliCandidate.run({
            root,
            args: [
              "open", "--output", "first",
              "--commission", "motion-hint", "--production", "independent",
            ],
            now: "2026-03-01T09:00:00Z",
          }),
        ),
        { record: "docs/acceptance/first.candidate.json", outcome: "no-candidate" },
      );
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});
