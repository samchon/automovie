import assert from "node:assert/strict";
import { test } from "vitest";

import { measureHumanLashLine } from "./measureHumanLashLine";

const STEP: number = 0.0005;
const COUNT: number = 61;

/** A straight line of vertices that step aside by turns. */
function zigzag(aside: number): { readonly positions: number[]; readonly line: number[] } {
  const line: number[] = Array.from({ length: COUNT }, (_: unknown, i: number): number => i);
  return { line, positions: line.flatMap((i: number): number[] => [STEP * i, i % 2 === 0 ? 0 : aside, 0]) };
}

test("a straight line keeps its own length at every vertex", (): void => {
  const { positions, line }: ReturnType<typeof zigzag> = zigzag(0);
  for (const reach of [0, 0.002])
    measureHumanLashLine(positions, line, reach).forEach((length: number, i: number): void => {
      assert.ok(Math.abs(length - STEP * i) < 1e-12);
    });
});

test("steps aside lengthen the line itself and hardly the smoothed one", (): void => {
  const { positions, line }: ReturnType<typeof zigzag> = zigzag(STEP);
  const straight: number = STEP * (COUNT - 1);
  assert.ok(Math.abs(measureHumanLashLine(positions, line, 0).at(-1)! - Math.SQRT2 * straight) < 1e-12);
  const smooth: Float64Array = measureHumanLashLine(positions, line, 0.002);
  assert.ok(smooth.at(-1)! >= straight && smooth.at(-1)! < 1.05 * straight);
  smooth.forEach((length: number, i: number): void => {
    if (i > 0) assert.ok(length > smooth[i - 1]!);
  });
});
