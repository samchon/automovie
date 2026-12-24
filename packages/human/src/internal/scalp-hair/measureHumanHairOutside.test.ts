import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import { measureHumanHairOutside } from "./measureHumanHairOutside";

test("only the farthest hair of a direction counts, and no root", (): void => {
  // Two hairs in one direction and one in another, each with its root and its tip.
  const positions: Float64Array = Float64Array.from([
    1.10, 0, 0, 1.11, 0, 0,
    1.10, 0, 0, 1.12, 0, 0,
    1, 0.10, 0, 1, 0.11, 0,
  ]);
  const shades: readonly number[] = [1, 0.1, 1, 0.8, 1, 0.4];
  const colours: Float32Array = Float32Array.from(
    shades.flatMap((shade: number): number[] => [shade, shade, shade]), (value: number): number => value / HUMAN_HAIR_BRIGHTEST,
  );
  assert.ok(Math.abs(measureHumanHairOutside({ count: 3, points: 2, positions }, colours, [1, 0, 0]) - 0.6) < 1e-6);
});
