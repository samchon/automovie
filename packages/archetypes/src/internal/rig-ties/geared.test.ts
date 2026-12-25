import assert from "node:assert/strict";
import { test } from "vitest";

import { geared } from "./geared";

test("the follower less the ratio times its leader stays at 0", (): void => {
  const factor = (tie: ReturnType<typeof geared>): unknown => tie.type === "sum" && tie.terms[1]!.factor;
  assert.equal(factor(geared("hour", "minute", 1 / 12)), -1 / 12);
  assert.equal(factor(geared("right", "left")), -1);
  assert.deepEqual(factor(geared<"ratio">("wheel", "crank", { dimension: "ratio" })), { operator: "*", left: -1, right: { dimension: "ratio" } });
});
