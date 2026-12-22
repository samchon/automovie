import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanHairDetail } from "./readHumanHairDetail";
import { widenHumanHair } from "./widenHumanHair";

test("detail falls linearly between its two distances and holds outside them", (): void => {
  assert.deepEqual(readHumanHairDetail(0), { density: 1, width: 1 });
  assert.deepEqual(readHumanHairDetail(1), { density: 1, width: 1 });
  assert.deepEqual(readHumanHairDetail(3), { density: 0.75, width: 1.5 });
  assert.deepEqual(readHumanHairDetail(5), { density: 0.5, width: 2 });
  assert.deepEqual(readHumanHairDetail(Infinity), { density: 0.5, width: 2 });
  for (const distance of [-1, NaN])
    assert.throws((): unknown => readHumanHairDetail(distance), RangeError);
});

test("widening doubles a ribbon's width about a hair that does not move", (): void => {
  // Two rows of a ribbon 4 mm wide at its root and 2 mm at its tip.
  const positions: number[] = [0.1, 0, -0.002, 0.1, 0, 0.002, 0.11, 0.02, -0.001, 0.11, 0.02, 0.001];
  const delta: Float32Array = widenHumanHair(positions);
  // A float32 displacement of millimetres rounds below a nanometre.
  for (const [i, value] of [0, 0, -0.002, 0, 0, 0.002, 0, 0, -0.001, 0, 0, 0.001].entries())
    assert.ok(nclose(delta[i]!, value, 1e-9));
});
