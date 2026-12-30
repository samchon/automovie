import assert from "node:assert/strict";
import { test } from "vitest";

import { gripOpening } from "../test/staging/gripOpening";
import { grip } from "./grip";

test.each(["left", "right"] as const)("the %s hand has the cupped, flat and horns openings", (side) => {
  for (const name of ["cupped", "flat", "horns"] as const)
    assert.deepEqual(grip.shape({ body: "a", side }, name), gripOpening(side, name));
});
