import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanMouthRimSides } from "./readHumanMouthRimSides";

test("names no side of a skin without a mouth", (): void => {
  assert.deepEqual(
    [...readHumanMouthRimSides([0, 1, 2], [0, 0, 0, 0, 1, 0, 0, 1, 1], ["trunk"], [0, 0, 0, 0, 1, 0, 0, 1, 1])],
    [0, 0, 0],
  );
});
