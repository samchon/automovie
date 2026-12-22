import type { IAutoMovieMotionTargetPoint, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import { findLedGaze } from "./findLedGaze";

function look(performer: string, start: string, end: string): Pick<IHumanAction, "row" | "parts"> {
  const row: Reader.IAction = {
    performer, action: "watch", program: "watch", role: null, overlay: null,
    occurrence: { root: "watch", path: ["watch"], iterations: [] },
    entry: 4, entryBase: "standing", exitBase: "standing", defaults: [], variations: [],
    interval: { start: 4, end: 10 }, decisive: null, requested: undefined,
    instants: [{ name: "turn", filmSecond: 5 }, { name: "leave", filmSecond: 9 }, { name: "end", filmSecond: 12 }], events: [],
  };
  return { row, parts: [{ type: "lookAt", props: { start, end, target: { type: "site", entity: "partner", site: "face" } } }] };
}

describe("findLedGaze", () => {
  test("a look leads the gaze between its instants, and no longer than its action lasts", () => {
    assert.deepEqual(findLedGaze("a", [look("a", "turn", "leave"), look("b", "turn", "leave")], []), [{ start: 5, end: 9 }]);
    assert.deepEqual(findLedGaze("a", [look("a", "turn", "end")], []), [{ start: 5, end: 10 }]);
  });

  test("a gaze alternation leads it over each of its dwells", () => {
    const target: IAutoMovieMotionTargetPoint = { kind: "point", frame: "world", at: { x: 0, y: 1, z: 2 } };
    const dwell = { start: 1, end: 2, target };
    assert.deepEqual(findLedGaze("a", [], [{ subject: "a", dwells: [dwell] }, { subject: "b", dwells: [dwell] }]), [{ start: 1, end: 2 }]);
  });
});
