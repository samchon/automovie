import assert from "node:assert/strict";
import { test } from "node:test";

import type { AutoMovieCliReviewTypes } from "../../review/AutoMovieCliReviewTypes";
import { readReviewFileOperation } from "./readReviewFileOperation";
import { readReviewOptions } from "./readReviewOptions";

const point: AutoMovieCliReviewTypes.ILegacyFileOptions = {
  file: "film.mp4",
  mark: null,
  requested: { from: 1.25, to: null },
  note: "Check the cut.",
  reviewer: "Director",
  decision: "accepted",
  viewed: "still",
  out: "reviews/act-one",
};

void test("selects create or rebind from the same fields as the command line", () => {
  const entries: [string, string][] = [
    ["file", "film.mp4"], ["at", "1.25"], ["note", "Check the cut."],
    ["reviewer", "Director"], ["decision", "accepted"],
    ["viewed", "still"], ["out", "reviews/act-one"],
  ];
  const parsed = readReviewOptions(new Map(entries));
  assert.ok(parsed.type === "create");
  assert.deepEqual(readReviewFileOperation(point), { ...point, type: "create" });
  assert.deepEqual(parsed, readReviewFileOperation(point));
  assert.equal(readReviewFileOperation(parsed), parsed);
  const prior = "reviews/act-one/review.json";
  assert.deepEqual(readReviewFileOperation({ ...point, mark: prior }), {
    ...point, mark: prior, type: "rebind",
  });
  assert.deepEqual(readReviewOptions(new Map([...entries, ["mark", prior]])), {
    ...point, mark: prior, type: "rebind",
  });
});

void test("replay retains the receipt path without copying mutable decision fields", () => {
  const previous = "reviews/old/review.json";
  const replay = readReviewFileOperation({ ...point, mark: previous, requested: null });
  assert.equal(replay.type, "replay");
  assert.deepEqual(
    [replay.file, replay.mark, replay.requested, replay.note, replay.reviewer, replay.decision, replay.viewed, replay.out],
    ["film.mp4", previous, null, null, null, null, null, "reviews/act-one"],
  );
  assert.throws(() => readReviewFileOperation({ ...point, requested: null }), /new review mark needs/u);
  assert.throws(() => readReviewFileOperation({ ...point, note: null }), /new review mark needs/u);
  assert.throws(() => readReviewFileOperation({ ...point, file: null }), /new review mark needs/u);
});
