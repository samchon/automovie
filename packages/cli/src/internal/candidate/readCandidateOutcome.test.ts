import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IAutoMovieCliCandidateRecord } from "../../candidate/IAutoMovieCliCandidateRecord";
import { readCandidateOutcome } from "./readCandidateOutcome";

describe("readCandidateOutcome", () => {
  test("distinguishes the five review states and gives a correction precedence", () => {
    const cases: readonly [
      boolean,
      boolean,
      readonly IAutoMovieCliCandidateRecord.RequestType[],
      IAutoMovieCliCandidateRecord.Outcome,
    ][] = [
      // presented, reviewed, requests, outcome
      [false, false, [], "no-candidate"],
      [true, false, ["correction"], "pending"],
      [true, true, ["revision", "correction"], "corrected"],
      [true, true, ["correction", "revision"], "corrected"],
      [true, true, ["revision"], "revised"],
      [true, true, [], "accepted"],
    ];
    for (const [presented, reviewed, requests, expected] of cases)
      assert.equal(
        readCandidateOutcome(makeRecord(presented, reviewed, requests)),
        expected,
      );
  });
});

function makeRecord(
  presented: boolean,
  reviewed: boolean,
  requests: readonly IAutoMovieCliCandidateRecord.RequestType[],
): IAutoMovieCliCandidateRecord {
  const at: string = "2026-04-01T01:00:00.000Z";
  return {
    output: "harbor--s01",
    production: "independent",
    commission: "motion-hint",
    openedAt: "2026-04-01T00:00:00.000Z",
    candidate: presented
      ? {
          subject: "harbor--s01",
          file: "media/automovie/harbor--s01/videos/film.mp4",
          sha256: "f".repeat(64),
          revision: null,
          presentedAt: at,
          observed: { mode: "playback", scope: "whole cut at 1x" },
          decision: "Approved for the user",
          unresolved: [],
          cost: null,
        }
      : null,
    requests: requests.map(
      (
        type: IAutoMovieCliCandidateRecord.RequestType,
      ): IAutoMovieCliCandidateRecord.IRequest => ({ type, note: type, at, mark: null }),
    ),
    reviewedAt: reviewed ? "2026-04-01T03:00:00.000Z" : null,
  };
}
