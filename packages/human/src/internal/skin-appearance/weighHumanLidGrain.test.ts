import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_LID_RING } from "../eye-rig/HUMAN_LID_RING";
import { weighHumanLidGrain } from "./weighHumanLidGrain";

test("the grain of the skin fades over a lid toward its margin", (): void => {
  // Margin, middle of the lid's skin, its end, the inner wall, and the margin's turn off the lids.
  const turns: readonly (readonly [number, number])[] =
    [[1, HUMAN_LID_RING.front], [1, 0.3], [1, 0.5], [1, 0.95], [0, 0]];
  const weights: Float32Array = weighHumanLidGrain({
    coordinates: Float64Array.from(turns.flatMap(([owner, turn]): number[] => [owner, 3, 2 * Math.PI * turn])),
    owners: ["head.mass", "eyelid.right"],
  });
  assert.ok(weights[1]! > 0 && weights[1]! < 1);
  assert.deepEqual([weights[0], ...weights.subarray(2)], [0, 1, 0, 1]);
});
