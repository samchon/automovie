import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanLashCrossing } from "./prepareHumanLashCrossing";

test("a fold sharing one corner cuts a lash halfway along its first segment", (): void => {
  // The first triangle holds the root. The second leaves it at the top
  // corner and crosses the X axis 0.5 mm in front of the seat.
  const positions = [
    0, 1, 0, 0, -1, 1, 0, -1, -1, 1, -1, 1, 1, -1, -1, 0, 1, 0,
  ].map((mm) => mm / 1000);
  for (const corner of [0, 5]) {
    const crosses = prepareHumanLashCrossing(
      { positions, indices: [0, 1, 2, corner, 3, 4] }, [{ seat: [0, 0, 0] }], 0.001,
    );
    for (const [mm, hit] of [[1, true], [0.25, false], [-1, false]] as const)
      assert.equal(crosses([0, 0, 0], new Float64Array([0, 0, 0, mm / 1000, 0, 0])), hit);
  }
});
