import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IAutoMovieCliCandidateChange } from "../../candidate/IAutoMovieCliCandidateChange";
import type { IAutoMovieCliCandidateRecord } from "../../candidate/IAutoMovieCliCandidateRecord";
import { updateCandidateRecord } from "./updateCandidateRecord";

const OUTPUT: string = "harbor--s01";
const OPENED: string = "2026-04-01T00:00:00.000Z";
const PRESENTED: string = "2026-04-01T01:00:00.000Z";
const REQUESTED: string = "2026-04-01T02:00:00.000Z";
const REVIEWED: string = "2026-04-01T03:00:00.000Z";

const intake: IAutoMovieCliCandidateChange = {
  type: "open",
  commission: "motion-hint",
  production: "independent",
  at: OPENED,
};

describe("updateCandidateRecord", () => {
  test("keeps earlier records unchanged while appending ordered review requests", () => {
    const opened: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, null, intake,
    );
    const candidate: IAutoMovieCliCandidateRecord.ICandidate =
      makeCandidate(PRESENTED);
    const presented: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, opened, { type: "present", candidate },
    );
    const revision: IAutoMovieCliCandidateRecord.IRequest =
      makeRequest("revision", PRESENTED);
    const correction: IAutoMovieCliCandidateRecord.IRequest =
      makeRequest("correction", REQUESTED);
    const revised: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, presented, { type: "request", request: revision },
    );
    const corrected: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, revised, { type: "request", request: correction },
    );
    const closed: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, corrected, { type: "complete", at: REVIEWED },
    );

    assert.deepEqual(closed, {
      output: OUTPUT,
      commission: "motion-hint",
      production: "independent",
      openedAt: OPENED,
      candidate,
      requests: [revision, correction],
      reviewedAt: REVIEWED,
    });
    assert.equal(opened.candidate, null);
    assert.deepEqual(presented.requests, []);
    assert.equal(presented.reviewedAt, null);
    assert.deepEqual(revised.requests, [revision]);
    assert.equal(corrected.reviewedAt, null);
  });

  test("accepts a step at the same instant as the step it follows", () => {
    const opened: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, null, intake,
    );
    const presented: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, opened, { type: "present", candidate: makeCandidate(OPENED) },
    );
    const closed: IAutoMovieCliCandidateRecord = updateCandidateRecord(
      OUTPUT, presented, { type: "complete", at: OPENED },
    );
    assert.equal(closed.reviewedAt, OPENED);
  });

  test("refuses repeated, missing and out-of-order review steps", () => {
    const opened: IAutoMovieCliCandidateRecord = {
      output: OUTPUT,
      commission: "motion-hint",
      production: "independent",
      openedAt: OPENED,
      candidate: null,
      requests: [],
      reviewedAt: null,
    };
    const presented: IAutoMovieCliCandidateRecord = {
      ...opened,
      candidate: makeCandidate(PRESENTED),
    };
    const requested: IAutoMovieCliCandidateRecord = {
      ...presented,
      requests: [makeRequest("correction", REQUESTED)],
    };
    const closed: IAutoMovieCliCandidateRecord = {
      ...requested,
      reviewedAt: REVIEWED,
    };
    const request: IAutoMovieCliCandidateChange = {
      type: "request",
      request: makeRequest("correction", REQUESTED),
    };
    const cases: readonly [
      IAutoMovieCliCandidateRecord | null,
      IAutoMovieCliCandidateChange,
      RegExp,
    ][] = [
      [opened, intake, /already open/u],
      [null, request, /at intake first/u],
      [
        presented,
        { type: "present", candidate: makeCandidate(REQUESTED) },
        /first candidate .* is already recorded/u,
      ],
      [opened, request, /Present the first candidate/u],
      [closed, request, /review .* has already ended/u],
      [
        opened,
        { type: "present", candidate: makeCandidate("2026-03-31T23:59:59.999Z") },
        /precedes intake/u,
      ],
      [
        requested,
        { type: "complete", at: "2026-04-01T01:59:59.999Z" },
        /precedes the previous step/u,
      ],
      [
        presented,
        { type: "request", request: makeRequest("revision", "2026-04-01T00:59:59.999Z") },
        /precedes the previous step/u,
      ],
    ];
    for (const [record, change, reason] of cases)
      assert.throws(
        () => updateCandidateRecord(OUTPUT, record, change),
        reason,
      );
  });
});

function makeCandidate(
  presentedAt: string,
): IAutoMovieCliCandidateRecord.ICandidate {
  return {
    subject: OUTPUT,
    file: "media/automovie/" + OUTPUT + "/videos/film.mp4",
    sha256: "f".repeat(64),
    revision: null,
    presentedAt,
    observed: { mode: "playback", scope: "whole cut at 1x" },
    decision: "Approved for the user",
    unresolved: [],
    cost: null,
  };
}

function makeRequest(
  type: IAutoMovieCliCandidateRecord.RequestType,
  at: string,
): IAutoMovieCliCandidateRecord.IRequest {
  return { type, note: type + " at " + at, at, mark: null };
}
