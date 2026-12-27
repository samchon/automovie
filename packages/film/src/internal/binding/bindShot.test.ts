import type { IAutoMovieShotBound } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { displayTime } from "../edit-clock/displayTime";
import type { IBinding } from "./IBinding";
import type { ICompiledScene } from "./ICompiledScene";
import { bindShot } from "./bindShot";

/** Bind a shot of the given seconds to a staging that runs from 0 s to 4 s. */
function bind(start: number, end: number): ReturnType<typeof bindShot> {
  const at = (seconds: number): IAutoMovieShotBound => ({ type: "second", seconds });
  const staging = { selection: { target: "staging", id: "work" } };
  const read = {
    staging,
    before: [],
    shot: { id: "wide", source: { start: at(start), end: at(end) }, subjects: [], events: [], editorialMarkers: [],
      solve: { type: "continuous" }, clearance: { type: "refuse", radius: 0.1 } },
  } as unknown as IBinding.IProjected;
  const scene = {
    staging: staging.selection,
    asked: { staging: staging.selection },
    result: { success: true, value: { motion: { interval: { start: 0, end: 4 }, bodies: [] }, report: { statements: [] } } },
    earlier: null,
    faults: [],
  } as unknown as ICompiledScene;
  return bindShot({ success: true, value: read }, scene);
}

test("a source that runs beyond the staging is cut to what they have in common, and told", (): void => {
  const { success } = bind(0, 4);
  assert.ok(success);
  for (const [start, end, taken] of [[0, 99, [0, 4]], [1, 99, [1, 4]], [5, 99, [0, 4]]] as const) {
    const bound = bind(start, end);
    assert.ok(!bound.success && bound.value);
    const { range } = bound.value;
    assert.deepEqual([displayTime(range.start), displayTime(range.end)], taken);
    assert.deepEqual(bound.errors.map(({ segments }) => segments), [["source"]]);
    assert.ok(bound.errors[0]!.reason.startsWith(`The shot runs from ${start} s to ${end} s, and the staging from 0 s to 4 s.`));
  }
});
