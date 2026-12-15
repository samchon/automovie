import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieHostReviewObservation } from "../../review/IAutoMovieHostReviewObservation";
import { readReviewObservation } from "./readReviewObservation";

const OBSERVED: IAutoMovieHostReviewObservation.IObserved = {
  firstFrame: 2,
  endFrame: 3,
  frameCount: 10,
  start: { ticks: 100, timeBase: [1, 1000] },
  end: { ticks: 150, timeBase: [1, 1000] },
};

const MARK: IAutoMovieHostReviewObservation = {
  version: 1,
  subject: "opening",
  file: "media/opening.mp4",
  sha256: "a".repeat(64),
  note: "The door is visible.",
  reviewer: "reviewer",
  decision: "accepted",
  viewed: "still",
  requested: { from: 0.1, to: null },
  observed: OBSERVED,
  unavailable: null,
  cut: { success: true, entry: 0, shot: "exterior" },
  previous: null,
};

test("review receipts admit a still at the inclusive frame start", () => {
  assert.deepEqual(readReviewObservation(MARK), MARK);
  assert.throws(
    () =>
      readReviewObservation({ ...MARK, requested: { from: 0.15, to: null } }),
    /Invalid file review receipt/u,
  );
});

test("review receipts refuse a different clock or a frame offset inconsistent with its ticks", () => {
  const invalid: readonly IAutoMovieHostReviewObservation.IObserved[] = [
    { ...OBSERVED, end: { ticks: 150, timeBase: [1, 1001] } },
    {
      ...OBSERVED,
      start: { ticks: 99, timeBase: [1, 1000] },
      end: { ticks: 149, timeBase: [1, 1000] },
    },
  ];
  for (const observed of invalid)
    assert.throws(
      () => readReviewObservation({ ...MARK, observed }),
      /Invalid file review receipt/u,
    );
});

test("review receipts refuse two frames for a still and admit that same playback interval", () => {
  const interval: IAutoMovieHostReviewObservation = {
    ...MARK,
    requested: { from: 0.1, to: 0.2 },
    observed: {
      ...OBSERVED,
      endFrame: 4,
      end: { ticks: 200, timeBase: [1, 1000] },
    },
  };
  assert.throws(
    () => readReviewObservation(interval),
    /a still selects one frame/u,
  );
  const playback: IAutoMovieHostReviewObservation = {
    ...interval,
    viewed: "playback",
  };
  assert.deepEqual(readReviewObservation(playback), playback);
});

void test("a saved acceptance must carry the actual reviewed interval on a positive native clock", () => {
  assert.throws(
    () => readReviewObservation({ accepted: true }),
    /Invalid file review receipt/u,
  );
  assert.throws(
    () =>
      readReviewObservation({
        ...MARK,
        observed: { ...OBSERVED, end: { ticks: 150, timeBase: [0, 1000] } },
      }),
    /Invalid file review receipt/u,
  );
  const playback: IAutoMovieHostReviewObservation = {
    ...MARK,
    viewed: "playback",
    requested: { from: 0.11, to: 0.18 },
    observed: {
      ...OBSERVED,
      endFrame: 4,
      end: { ticks: 200, timeBase: [1, 1000] },
    },
  };
  assert.equal(readReviewObservation(playback), playback);
  assert.throws(
    () =>
      readReviewObservation({
        ...playback,
        requested: { from: 0.09, to: 0.18 },
      }),
    /Invalid file review receipt/u,
  );
  assert.throws(
    () =>
      readReviewObservation({
        ...playback,
        requested: { from: 0.16, to: 0.18 },
      }),
    /Invalid file review receipt/u,
  );
  assert.throws(
    () =>
      readReviewObservation({
        ...playback,
        requested: { from: 0.11, to: 0.14 },
      }),
    /Invalid file review receipt/u,
  );
});
