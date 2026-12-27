import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { chainCurves } from "./chainCurves";

test("an attitude goes on on the side of the one before it, and a number with its own sign", (): void => {
  const curve = (kind: "scalar" | "attitude", start: number, rows: readonly number[]): IAutoMovieStagedCurve =>
    ({ kind, width: kind === "scalar" ? 1 : 4, times: Float64Array.of(start, start + 1), coefficients: Float64Array.from(rows) });
  const whole: readonly number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
  const half: readonly number[] = [0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0];
  const against = (rows: readonly number[]): readonly number[] => rows.map((value) => 0 - value);

  // The third one lies on the side of the second as it was given, so it is turned as well.
  const turned = chainCurves([curve("attitude", 0, whole), curve("attitude", 1, against(half)), curve("attitude", 2, against(whole))]);
  assert.deepEqual([...turned.times], [0, 1, 2, 3]);
  assert.deepEqual([...turned.coefficients].map((value) => value + 0), [...whole, ...half, ...whole]);

  const numbers = chainCurves([curve("scalar", 0, [2, 0, 0, 0]), curve("scalar", 1, [-2, 1, 0, 0])]);
  assert.deepEqual([...numbers.coefficients], [2, 0, 0, 0, -2, 1, 0, 0]);
});
