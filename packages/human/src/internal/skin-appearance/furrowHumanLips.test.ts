import assert from "node:assert/strict";
import { test } from "vitest";

import { furrowHumanLips } from "./furrowHumanLips";

test("the furrows only cut in, and change faster across the lip than along a furrow", (): void => {
  let across: number = 0;
  let along: number = 0;
  let deepest: number = 0;
  for (let u: number = -24; u < 24; u += 0.1)
    for (let v: number = 0; v < 9; v += 0.5) {
      const here: number = furrowHumanLips(u, 1600 + v, 9);
      assert.ok(here <= 0 && here >= -0.0001);
      deepest = Math.min(deepest, here);
      across += Math.abs(furrowHumanLips(u + 0.1, 1600 + v, 9) - here);
      along += Math.abs(furrowHumanLips(u, 1600 + v + 0.1, 9) - here);
    }
  assert.ok(deepest < -0.00005, String(deepest));
  assert.ok(across > 2 * along, `${across} ${along}`);
  assert.notEqual(furrowHumanLips(3, 1604, 9), furrowHumanLips(3, 1604, 10));
});
