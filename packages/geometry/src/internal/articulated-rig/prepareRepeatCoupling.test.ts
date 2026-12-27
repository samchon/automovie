import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareRepeatCoupling } from "./prepareRepeatCoupling";

test("adds the way of a round to each repeat of the rows, both ways", (): void => {
  // One round goes from 10 to 40, rises to 6 at 20 and ends 4 above its begin.
  const read = prepareRepeatCoupling([10, 20, 40], [1, 6, 5]);
  for (const [x, y] of [[10, 1], [15, 3.5], [30, 5.5], [40, 5], [45, 7.5], [-20, -3], [-15, -0.5], [310, 41]] as const)
    assert.ok(nclose(read(x), y, 1e-12), `${x}: ${read(x)}`);
});
