import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairDetail } from "./IHumanHairDetail";
import { readHumanHairDetail } from "./readHumanHairDetail";
import { widenHumanHair } from "./widenHumanHair";

test("farther hair is thinned and widened alike, near hair is whole, and the far end holds", (): void => {
  const near: IHumanHairDetail = readHumanHairDetail(0);
  const far: IHumanHairDetail = readHumanHairDetail(Infinity);
  assert.deepEqual(near, { density: 1, width: 1 });
  assert.ok(far.density > 0 && far.density < 1);
  // What the thinned hair covers, its wider fibres cover.
  assert.ok(nclose(far.density * far.width, 1, 1e-12));
  let last: IHumanHairDetail = near;
  for (let distance: number = 0; distance <= 100; distance += 0.1) {
    const detail: IHumanHairDetail = readHumanHairDetail(distance);
    assert.ok(detail.density <= last.density && detail.density >= far.density);
    assert.ok(detail.width >= last.width && detail.width <= far.width);
    // Both run the same share of their ways.
    assert.ok(nclose((1 - detail.density) / (1 - far.density), (detail.width - 1) / (far.width - 1), 1e-12));
    last = detail;
  }
  assert.deepEqual(last, far);
  for (const distance of [-1, NaN])
    assert.throws((): unknown => readHumanHairDetail(distance), RangeError);
});

test.each([0.5, 1, 3])("widening doubles a ribbon of width %s about a hair that does not move", (size: number): void => {
  // Two rows of a ribbon that narrows towards its tip.
  const rows: readonly (readonly [middle: readonly number[], half: number])[] =
    [[[0.1, 0, 0], 0.002 * size], [[0.11, 0.02, 0.003], 0.001 * size]];
  const positions: number[] = rows.flatMap(([[x, y, z], half]): number[] => [x!, y!, z! - half, x!, y!, z! + half]);
  const delta: Float32Array = widenHumanHair(positions);
  // A float32 displacement of millimetres rounds below a nanometre.
  for (const [i, value] of rows.flatMap(([, half]): number[] => [0, 0, -half, 0, 0, half]).entries())
    assert.ok(nclose(delta[i]!, value, 1e-9));
});
