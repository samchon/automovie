import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createGradientNoise2Slope } from "./createGradientNoise2Slope";

test("the order of the points changes no height and no slope, across cells that share a row or a column", (): void => {
  const points = [-1, 0, 1].flatMap((column) => [0, 1].flatMap((row) =>
    [0, 0.25, 0.75].map((within) => [column + within, row + 0.5] as const)));
  const { kept, fresh } = readEveryOrder(
    () => {
      const read = createGradientNoise2Slope("0123456789abcdef");
      return ([x, y]) => read(x, y);
    },
    points,
  );
  assert.deepEqual(kept, fresh);
});
