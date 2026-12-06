import type { IAutoMovieMotionHumanCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCutRow } from "./prepareHumanCutRow";
import { prepareHumanCutTable } from "./prepareHumanCutTable";

const walk: IAutoMovieMotionHumanCut.IRow = {
  target: "walk",
  window: { start: 0.6, end: 1 },
};
const named: IAutoMovieMotionHumanCut.IRow = {
  target: "any",
  window: { start: "release", end: "end" },
};

test("groups the rows by target in authored order and admits rows that do not overlap", () => {
  const early: IAutoMovieMotionHumanCut.IRow = {
    ...walk,
    window: { start: 0.2, end: 0.6 },
  };
  const stroke: IAutoMovieMotionHumanCut.IRow = {
    ...named,
    window: { start: "stroke", end: "end" },
  };
  assert.deepEqual(
    { ...prepareHumanCutTable({ rows: [walk, named, early, { ...walk, target: "run" }, stroke] }) },
    {
      walk: [prepareHumanCutRow(walk), prepareHumanCutRow(early)],
      any: [prepareHumanCutRow(named), prepareHumanCutRow(stroke)],
      run: [prepareHumanCutRow(walk)],
    },
  );
});

test("refuses the first row whose window overlaps an earlier row of its target", () => {
  const cases: [IAutoMovieMotionHumanCut.IRow[], string][] = [
    [[{ ...walk, window: { start: 0.2, end: 0.7 } }, walk], "rows[1]"],
    [[named, { ...named, entry: 0.5 }], "rows[1]"],
    [[walk, named, { ...walk, target: "run" }, { ...walk, window: { start: 0.9, end: 1 } }, walk], "rows[3]"],
  ];
  for (const [rows, axis] of cases)
    assert.throws(
      (): unknown => prepareHumanCutTable({ rows }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "cut" &&
        error.axis === axis,
    );
});

test("refuses a bad row by the row's own refusal before any overlap", () => {
  assert.throws(
    (): unknown =>
      prepareHumanCutTable({ rows: [walk, { ...walk, blend: -1 }] }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "blend",
  );
});
