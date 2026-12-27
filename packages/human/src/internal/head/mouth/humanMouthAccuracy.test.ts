import assert from "node:assert/strict";
import { test } from "vitest";

import { humanMouthAccuracy } from "./humanMouthAccuracy";

test("each mouth construction step gets one third of the positive skin error in millimetres", (): void => {
  for (const accuracy of [0, -0.001])
    assert.throws(() => humanMouthAccuracy(accuracy), RangeError);
  assert.equal(humanMouthAccuracy(0.00075), 0.25);
});
