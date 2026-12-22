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
    assert.deepEqual(findLedGaze("a", ["a", "b"], [look("a", "turn", "leave"), look("b", "turn", "leave")], []), [{ start: 5, end: 9 }]);
    assert.deepEqual(findLedGaze("a", ["a", "b"], [look("a", "turn", "end")], []), [{ start: 5, end: 10 }]);
  });

  test("a look at another performer's face names them, and one at a thing or at their own face names nobody", () => {
    const watching = look("a", "turn", "leave");
    assert.deepEqual(findLedGaze("a", ["a", "partner"], [watching], []), [{ start: 5, end: 9, watched: "partner" }]);
    assert.deepEqual(findLedGaze("partner", ["partner"], [look("partner", "turn", "leave")], []), [{ start: 5, end: 9 }]);
    const face = { kind: "person", subject: "b", region: "face" } as const;
    const hand = { kind: "person", subject: "b", region: "palmLeft" } as const;
    assert.deepEqual(findLedGaze("a", ["a", "b"], [], [{ subject: "a", dwells: [
      { start: 0, end: 1, target: face }, { start: 1, end: 2, target: face, aside: "left" }, { start: 2, end: 3, target: hand },
    ] }]), [{ start: 0, end: 1, watched: "b" }, { start: 1, end: 2 }, { start: 2, end: 3 }]);
  });

  test("a look stated by its arrival starts one jump of the eyes before it", () => {
    const { row } = look("a", "turn", "leave");
    const [led] = findLedGaze("a", ["a"], [{ row, parts: [{ type: "lookAt", props: {
      start: "start", end: "end", arrival: "turn", quiet: { opens: "turn", decisive: "leave" },
      target: { type: "site", entity: "rim", site: "face" },
    } }] }], []);
    assert.deepEqual({ ...led, start: 0 }, { start: 0, end: 10, arrival: 5 });
    assert.ok(led!.start < 5 && led!.start > 4.9);
  });

  test("a gaze alternation leads it over each of its dwells", () => {
    const target: IAutoMovieMotionTargetPoint = { kind: "point", frame: "world", at: { x: 0, y: 1, z: 2 } };
    const dwell = { start: 1, end: 2, target };
    assert.deepEqual(findLedGaze("a", ["a", "b"], [], [{ subject: "a", dwells: [dwell] }, { subject: "b", dwells: [dwell] }]), [{ start: 1, end: 2 }]);
  });
});
