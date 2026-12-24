import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { SceneTrack } from "../../scenes/SceneTrack";
import { holdPlacements } from "./holdPlacements";

const at = (x: number, bones: readonly string[] = ["frame", "door"]): SceneTrack.IPlacement[] =>
  bones.map((bone) => ({ bone, position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }));
const rest = (): SceneTrack.IPlacement[] => at(-1, ["frame"]);

describe("holdPlacements", (): void => {
  test("a prop that cannot be read stays where it was read last and goes on when it can be", (): void => {
    const failed: [unknown, number][] = [];
    const error: Error = new Error("no frame");
    const read = holdPlacements((seconds: number): SceneTrack.IPlacement[] | null => {
      if (seconds === 1) throw error;
      return seconds === 2 ? null : at(seconds);
    }, rest, (thrown, seconds) => failed.push([thrown, seconds]));
    assert.deepEqual([0, 1, 2, 3].map((seconds) => read(seconds)), [at(0), at(0), at(0), at(3)]);
    assert.deepEqual(failed, [[error, 1]], "a reader that returns null has reported its own finding");
  });

  test("a prop that cannot be read at first keeps its placement and one layout", (): void => {
    const read = holdPlacements(
      (seconds: number): SceneTrack.IPlacement[] | null => seconds === 0 ? null : at(seconds), rest, assert.fail,
    );
    assert.deepEqual([0, 1].map((seconds) => read(seconds)), [rest(), rest()]);
  });
});
