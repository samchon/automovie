import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanSkinSprings } from "./IHumanSkinSprings";
import { relaxHumanSkinShift } from "./relaxHumanSkinShift";

/** Springs from rows of a start, an end, a weight and a wanted change along X. */
function springs(rows: readonly (readonly [from: number, to: number, weight: number, want: number])[]): IHumanSkinSprings {
  return {
    from: Int32Array.from(rows, ([from]): number => from),
    to: Int32Array.from(rows, ([, to]): number => to),
    weight: Float64Array.from(rows, ([, , weight]): number => weight),
    want: Float64Array.from(rows.flatMap(([, , , want]): number[] => [want, 0, 0])),
  };
}

describe("relaxHumanSkinShift", (): void => {
  test("shares a wanted change between two springs by their weights", (): void => {
    const shift: Float64Array = new Float64Array(3);
    relaxHumanSkinShift(springs([[-1, 0, 1, 1], [0, -1, 3, 0]]), shift);
    assert.ok(Math.abs(shift[0]! + 0.25) < 1e-9, `${shift[0]}`);
    assert.deepEqual([shift[1], shift[2]], [0, 0]);
  });

  test("runs evenly from a moved end to a still one, also over an edge that two triangles share", (): void => {
    const shift: Float64Array = new Float64Array(12);
    relaxHumanSkinShift(springs([
      [-1, 0, 30, 1], [0, 1, 0.5, 0], [1, 0, 0.5, 0], [1, 2, 1, 0], [2, 3, 1, 0], [3, -1, 1, 0],
    ]), shift);
    // One pull runs through the whole row, a stiff spring and four of weight one.
    const pull: number = 1 / (1 / 30 + 4);
    for (let v: number = 0; v < 4; ++v)
      assert.ok(Math.abs(shift[3 * v]! + pull * (4 - v)) < 1e-9, `vertex ${v} moves ${shift[3 * v]}`);
  });
});
