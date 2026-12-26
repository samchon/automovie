import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import { turnHumanMedian } from "./turnHumanMedian";

const station = (place: number, corner?: "front" | "behind"): IHumanLimbForm.IStation =>
  ({ place, girth: {}, ratio: 1, square: 0, side: 0, front: 0, corner });

describe("turnHumanMedian", (): void => {
  /** Nineteen points of half a sketch lie ten degrees apart, 36 round the whole. */
  const HALF: number = 19;

  test("turns the lines beside the front and beside the back, each side alike", (): void => {
    const turns = turnHumanMedian([station(1), station(2, "front"), station(3, "behind")], [1, 1.5, 2, 2.5, 3], HALF);
    assert.deepEqual(turns, [
      { row: 2, points: [15, 16, 17, 18, 19, 20, 21] },
      { row: 4, points: [33, 34, 35, 0, 1, 2, 3] },
    ]);
  });

  test("leaves out a corner on which no sketch lies", (): void => {
    assert.deepEqual(turnHumanMedian([station(2, "front")], [1, 1.9, 2.1], HALF), []);
  });
});
