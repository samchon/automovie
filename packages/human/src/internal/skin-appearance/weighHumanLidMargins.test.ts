import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_LID_RING } from "../eye-rig/HUMAN_LID_RING";
import { weighHumanLidMargins } from "./weighHumanLidMargins";

test("the lining of a lid is wet and the skin before it dry", (): void => {
  // Back edge, front half of the margin, skin, the inner wall, and the same turn off the lids.
  const turns: readonly (readonly [number, number])[] =
    [[1, 0], [1, 0.7 * HUMAN_LID_RING.front], [1, 2 * HUMAN_LID_RING.front], [1, 0.95], [0, 0.95]];
  const weights: Float32Array = weighHumanLidMargins({
    coordinates: Float64Array.from(turns.flatMap(([owner, turn]): number[] => [owner, 3, 2 * Math.PI * turn])),
    owners: ["head.mass", "eyelid.right"],
  });
  assert.ok(weights[1]! > 0 && weights[1]! < 1);
  assert.deepEqual([weights[0], ...weights.subarray(2)], [1, 0, 1, 0]);
});
