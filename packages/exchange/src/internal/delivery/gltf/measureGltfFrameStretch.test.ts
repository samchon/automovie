import { nclose } from "@automovie/config";
import type { IAutoMovieExportObservation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureGltfFrameStretch } from "./measureGltfFrameStretch";

function maxima(x: number, y: number, z: number, tangent: readonly number[]): number[] {
  return measureGltfFrameStretch(
    [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 5, 6, 7, 1],
    [0, 0, 1],
    tangent,
  ).map(({ maximum }: IAutoMovieExportObservation): number => maximum);
}

test("a wall stretched four times along its picture keeps the axes and loses a slope ratio", (): void => {
  const [angle, ratio]: number[] = maxima(4, 1, 1, [1, 0, 0, 1]);
  assert.ok(nclose(angle!, 0, 1e-15));
  assert.ok(nclose(ratio!, 0.75, 1e-15));
  // On a diagonal picture the tangent turns toward x and its gradient away from it.
  const [turned]: number[] = maxima(4, 1, 1, [Math.SQRT1_2, Math.SQRT1_2, 0, 1]);
  assert.ok(nclose(turned!, Math.atan(4) - Math.atan(1 / 4), 1e-12));
});

test("a mirrored wall keeps its tangent and turns the axis across it by half a turn", (): void => {
  // With x reversed the normal stays z and T is -x, so z x T = -y while the picture still runs along y.
  const [angle, ratio]: number[] = maxima(-1, 1, 1, [1, 0, 0, 1]);
  assert.ok(nclose(angle!, Math.PI, 1e-15));
  assert.ok(nclose(ratio!, 0, 1e-15));
});

test("an equal scale and a stretch along the normal change nothing", (): void => {
  for (const value of [...maxima(3, 3, 3, [0.6, 0.8, 0, -1]), ...maxima(2, 2, 9, [0.6, 0.8, 0, -1])])
    assert.ok(nclose(value, 0, 1e-15));
});
