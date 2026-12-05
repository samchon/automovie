import type { IAutoMovieMotionHumanCut } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanCutRow } from "./prepareHumanCutRow";
import { readHumanCutBlendSeconds } from "./readHumanCutBlendSeconds";

const walk: IAutoMovieMotionHumanCut.IRow = {
  target: "walk",
  window: { start: 0.6, end: 1 },
};

/** Whether a call refuses a parameter on the given axis within the given range. */
function refuses(
  axis: string,
  minimum: number,
  maximum: number | null,
): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis &&
    error.feasible?.kind === "range" &&
    error.feasible.minimum === minimum &&
    error.feasible.maximum === maximum;
}

describe("prepareHumanCutRow", () => {
  test("drops the target, defaults the kind and entry, and copies only given fields", () => {
    assert.deepEqual(prepareHumanCutRow(walk), {
      window: { start: 0.6, end: 1 },
      kind: "inertialize",
      entry: 0,
    });
    assert.deepEqual(
      prepareHumanCutRow({
        ...walk,
        kind: "phase",
        entry: "plant",
        keep: ["stanceFoot"],
        blend: 0.15,
        marker: "plant",
      }),
      {
        window: { start: 0.6, end: 1 },
        kind: "phase",
        entry: "plant",
        keep: ["stanceFoot"],
        blend: 0.15,
        marker: "plant",
      },
    );
  });

  test("opens each named window where its name says and keeps it open to the end", () => {
    const cases: [IAutoMovieMotionHumanCut.Window, number | string][] = [
      ["anytime", 0],
      ["fromStroke", "stroke"],
      ["fromStrokeEnd", "strokeEnd"],
      ["fromRelax", "relax"],
    ];
    for (const [window, start] of cases)
      assert.deepEqual(prepareHumanCutRow({ target: "any", window }).window, {
        start,
        end: 1,
      });
  });

  test("reads a named blend as its default's seconds", () => {
    assert.equal(
      prepareHumanCutRow({ ...walk, blend: "deliberate" }).blend,
      AutoMovieMotionHumanDefaults.ENTRIES["cut.deliberate"].value,
    );
  });

  test("admits closed share bounds, event names and a zero blend", () => {
    for (const row of [
      { ...walk, window: { start: 0, end: 0 }, entry: 1, blend: 0 },
      { ...walk, window: { start: 1, end: 1 }, entry: 0 },
      // A named bound has no order against a share.
      { ...walk, window: { start: "release", end: 0.25 }, entry: "catch" },
    ])
      assert.doesNotThrow((): unknown => prepareHumanCutRow(row));
  });

  test("refuses each bad field on its own axis with its feasible range", () => {
    const cases: [IAutoMovieMotionHumanCut.IRow, string, number, number | null][] = [
      [{ ...walk, window: { start: -0.1, end: 1 } }, "window.start", 0, 1],
      [{ ...walk, window: { start: 0.5, end: 1.2 } }, "window.end", 0, 1],
      [{ ...walk, window: { start: 0.8, end: 0.4 } }, "window.end", 0.8, 1],
      [{ ...walk, entry: -0.1 }, "entry", 0, 1],
      [{ ...walk, entry: 1.5 }, "entry", 0, 1],
      [{ ...walk, blend: -1 }, "blend", 0, null],
    ];
    for (const [row, axis, minimum, maximum] of cases)
      assert.throws(
        (): unknown => prepareHumanCutRow(row),
        refuses(axis, minimum, maximum),
      );
  });

  test("refuses the first bad field: shares, then the reversed window, then the blend", () => {
    const cases: [IAutoMovieMotionHumanCut.IRow, string, number, number | null][] = [
      [{ ...walk, window: { start: 2, end: 3 }, entry: 2 }, "window.start", 0, 1],
      [{ ...walk, window: { start: 0.5, end: 0.25 }, entry: 2 }, "entry", 0, 1],
      [{ ...walk, window: { start: 0.5, end: 0.25 }, blend: -1 }, "window.end", 0.5, 1],
    ];
    for (const [row, axis, minimum, maximum] of cases)
      assert.throws(
        (): unknown => prepareHumanCutRow(row),
        refuses(axis, minimum, maximum),
      );
  });
});

describe("readHumanCutBlendSeconds", () => {
  test("reads every named blend as its default, slowest last", () => {
    const names: readonly IAutoMovieMotionHumanCut.Blend[] = [
      "reflex",
      "quick",
      "smooth",
      "deliberate",
    ];
    const seconds: number[] = names.map(readHumanCutBlendSeconds);
    assert.deepEqual(
      seconds,
      names.map(
        (name: IAutoMovieMotionHumanCut.Blend): unknown =>
          AutoMovieMotionHumanDefaults.ENTRIES[`cut.${name}`].value,
      ),
    );
    for (let i: number = 1; i < seconds.length; ++i)
      assert.ok(seconds[i]! > seconds[i - 1]!);
  });
});
