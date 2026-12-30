import type { IAutoMovieProductionCheckReview } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieFilmCheckJudging } from "../../services/AutoMovieFilmCheckJudging";

describe("film review check judging", () => {
  const check: IAutoMovieProductionCheckReview = {
    id: "hold",
    title: "Watch the second hold",
    scope: "second occurrence, frames 0–1",
    kind: "review",
    subject: "walk",
    file: "film.mp4",
    observation: "review.json",
    viewed: "playback",
    occurrence: { entry: 1, shot: "hold" },
    frames: { fromFrame: 0, endFrame: 2 },
  };
  const still: IAutoMovieProductionCheckReview = {
    ...check,
    title: "Inspect the still of the hold",
    scope: "second occurrence, frame 1",
    viewed: "still",
    frames: { fromFrame: 1, endFrame: 2 },
  };
  const bytes: string = "f".repeat(64);
  const observed: AutoMovieFilmCheckJudging.IObservedFrames = {
    firstFrame: 0,
    endFrame: 2,
    start: { ticks: 0, timeBase: [1, 2] },
    end: { ticks: 2, timeBase: [1, 2] },
  };
  const accepted: AutoMovieFilmCheckJudging.IObservation = {
    subject: "walk",
    sha256: bytes,
    note: "The intended pause holds.",
    reviewer: "Director",
    decision: "accepted",
    viewed: "playback",
    requested: { from: 0, to: 1 },
    observed,
    cut: { success: true, entry: 1, shot: "hold" },
  };
  const played: AutoMovieFilmCheckJudging.IReviewedRecord = {
    type: "reviewed",
    observation: accepted,
    sameFile: true,
    sha256: bytes,
    span: "interval",
    accepts: true,
  };
  const seen: AutoMovieFilmCheckJudging.IReviewedRecord = {
    ...played,
    observation: {
      ...accepted,
      viewed: "still",
      requested: { from: 0.75, to: null },
      observed: {
        ...observed,
        firstFrame: 1,
        start: { ticks: 1, timeBase: [1, 2] },
      },
    },
    span: "frame",
  };

  function judge(
    selected: IAutoMovieProductionCheckReview,
    record: AutoMovieFilmCheckJudging.IReviewRecord,
  ): readonly string[] {
    const { state, message, evidence } = AutoMovieFilmCheckJudging.review({
      check: selected,
      record,
    });
    assert.equal(evidence, selected.observation);
    return [state, message];
  }

  function observing(
    change: Partial<AutoMovieFilmCheckJudging.IObservation>,
  ): AutoMovieFilmCheckJudging.IReviewedRecord {
    return { ...played, observation: { ...accepted, ...change } };
  }

  test("leaves a locator, a still, a partial playback and non-finite spans pending", () => {
    const decide: string =
      "Record playback and a named decision for the current video over frames 0–1.";
    const locator = observing({ reviewer: null, decision: null, viewed: null });
    assert.deepEqual(judge(check, { ...locator, span: null, accepts: false }), [
      "awaiting-review",
      decide,
    ]);
    assert.deepEqual(judge(check, seen), ["awaiting-review", decide]);
    for (const requested of [
      { from: 0.1, to: 1 },
      { from: 0, to: 0.9 },
      { from: 0, to: null },
      { from: Number.NaN, to: 1 },
      { from: 0, to: Number.NaN },
    ])
      assert.deepEqual(judge(check, observing({ requested })), [
        "awaiting-review",
        "The recorded continuous review covers only part of the required span.",
      ]);
  });

  test("passes a named acceptance of the exact occurrence, interval, file and bytes only", () => {
    assert.deepEqual(judge(check, played), [
      "passed",
      "Recorded playback accepted by Director. The intended pause holds.",
    ]);
    const other: string =
      "The observation addresses a different subject or video.";
    assert.deepEqual(
      judge(check, { ...played, sameFile: false, sha256: null }),
      ["awaiting-review", other],
    );
    assert.deepEqual(judge(check, observing({ subject: "run" })), [
      "awaiting-review",
      other,
    ]);
    for (const cut of [
      { success: true, entry: 0, shot: "hold" },
      { success: true, entry: 1, shot: "turn" },
      { success: false },
    ] as const)
      assert.equal(judge(check, observing({ cut }))[0], "awaiting-review");
    assert.equal(
      judge({ ...check, frames: { fromFrame: 1, endFrame: 3 } }, played)[0],
      "awaiting-review",
    );
    assert.deepEqual(judge(check, { ...played, sha256: "0".repeat(64) }), [
      "stale",
      "The reviewer observed earlier bytes at this path.",
    ]);
    assert.deepEqual(judge(check, { ...played, sha256: null }), [
      "unobserved",
      "Restore or render film.mp4 before requesting review.",
    ]);
  });

  test("certifies one frame from a still decision and rejects multi-frame still spans", () => {
    assert.equal(judge(still, seen)[0], "passed");
    assert.deepEqual(
      judge(
        { ...still, frames: check.frames },
        { ...seen, observation: { ...seen.observation, observed } },
      ),
      ["awaiting-review", "A still decision can cover only one frame."],
    );
    assert.deepEqual(judge(still, played), [
      "awaiting-review",
      "Record still and a named decision for the current video over frame 1.",
    ]);
  });

  test("fails on a decision that asks for a repair", () => {
    const repair = observing({
      decision: "needs-repair",
      note: "The hold shows a prop jump.",
    });
    assert.deepEqual(judge(check, { ...repair, accepts: false }), [
      "failed",
      "Recorded playback needs-repair by Director. The hold shows a prop jump.",
    ]);
  });

  test("asks for a missing or damaged record and refuses invalid frame intervals", () => {
    assert.deepEqual(judge(check, { type: "missing" }), [
      "awaiting-review",
      "Record playback review of frames 0–1.",
    ]);
    assert.deepEqual(judge(still, { type: "missing" }), [
      "awaiting-review",
      "Record still review of frame 1.",
    ]);
    assert.deepEqual(
      judge(still, { type: "damaged", reason: "Invalid file review JSON" }),
      [
        "unobserved",
        "Invalid file review JSON. Select a valid still receipt for frame 1.",
      ],
    );
    for (const frames of [
      { fromFrame: 2, endFrame: 2 },
      { fromFrame: -1, endFrame: 1 },
      { fromFrame: 0.5, endFrame: 2 },
      { fromFrame: Number.NaN, endFrame: 2 },
    ])
      assert.throws(
        () => judge({ ...check, frames }, { type: "missing" }),
        /nonempty zero-based frame interval/u,
      );
  });

  test("anchors interval span checks at nonzero starting timestamps and sub-intervals", () => {
    // Nonzero starting PTS: frames [0, 2) span ticks [10, 12) at 1/2 s => [5.0 s, 6.0 s].
    const shiftedObserved: AutoMovieFilmCheckJudging.IObservedFrames = {
      firstFrame: 0,
      endFrame: 2,
      start: { ticks: 10, timeBase: [1, 2] },
      end: { ticks: 12, timeBase: [1, 2] },
    };
    assert.equal(
      judge(
        check,
        observing({ observed: shiftedObserved, requested: { from: 5, to: 6 } }),
      )[0],
      "passed",
    );
    // Zero-origin [0, 1] and partial shifted spans [5.1, 6] / [5, 5.9] must NOT pass.
    for (const requested of [
      { from: 0, to: 1 },
      { from: 5.1, to: 6 },
      { from: 5, to: 5.9 },
    ])
      assert.deepEqual(
        judge(check, observing({ observed: shiftedObserved, requested })),
        [
          "awaiting-review",
          "The recorded continuous review covers only part of the required span.",
        ],
      );

    // Sub-interval with nonzero firstFrame: observed frames [2, 6) cover ticks [12, 16) at 1/2 s => [6.0 s, 8.0 s].
    // Check asks for frames [3, 5) => [6.5 s, 7.5 s].
    const subObserved: AutoMovieFilmCheckJudging.IObservedFrames = {
      firstFrame: 2,
      endFrame: 6,
      start: { ticks: 12, timeBase: [1, 2] },
      end: { ticks: 16, timeBase: [1, 2] },
    };
    const subCheck: IAutoMovieProductionCheckReview = {
      ...check,
      frames: { fromFrame: 3, endFrame: 5 },
    };
    assert.equal(
      judge(
        subCheck,
        observing({ observed: subObserved, requested: { from: 6.5, to: 7.5 } }),
      )[0],
      "passed",
    );
    assert.equal(
      judge(
        subCheck,
        observing({ observed: subObserved, requested: { from: 6.6, to: 7.5 } }),
      )[0],
      "awaiting-review",
    );
    assert.equal(
      judge(
        subCheck,
        observing({ observed: subObserved, requested: { from: 6.5, to: 7.4 } }),
      )[0],
      "awaiting-review",
    );
  });
});
