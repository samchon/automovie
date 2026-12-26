import assert from "node:assert/strict";
import { test } from "vitest";

import { halveHumanHairTurn } from "./halveHumanHairTurn";

test("half of a doubled angle is the angle, whatever the length of the sum", (): void => {
  for (const length of [1e-12, 0.3, 7])
    for (let degrees: number = -89.5; degrees <= 90; degrees += 0.5) {
      const angle: number = degrees * Math.PI / 180;
      const [cosine, sine]: readonly [number, number] = halveHumanHairTurn(length * Math.cos(2 * angle), length * Math.sin(2 * angle));
      assert.ok(Math.hypot(cosine - Math.cos(angle), sine - Math.sin(angle)) < 1e-14, `${degrees} at ${length}`);
    }
});

test("hairs that cancel each other leave the upright way", (): void => {
  assert.deepEqual(halveHumanHairTurn(0, 0), [1, 0]);
});
