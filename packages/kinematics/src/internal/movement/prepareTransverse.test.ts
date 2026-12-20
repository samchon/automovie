import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { prepareTransverse } from "./prepareTransverse";

const frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };
const axis = { x: 1, y: 0, z: 0 };

test("a transverse chain reads one slope per link and stays within analytic extrema", () => {
  const plan = prepareTransverse([0.2, 0.4, 0.4], 1, 1, 0, 0.1, axis, frame, 0, 1);
  assert.ok(plan);
  const hinges = ["a", "b"];
  const atan = vi.spyOn(Math, "atan");
  try {
    plan.pose(0.25, hinges);
    assert.equal(atan.mock.calls.length, 3);
  } finally {
    atan.mockRestore();
  }
  const peaks = [0, 0];
  for (let i = 0; i <= 4096; ++i) {
    const t = i / 4096;
    const disp = (s: number) => s * s * 0.1 * Math.sin(2 * Math.PI * (t - s));
    const stations = [0, 0.2, 0.6, 1];
    const angles = [0.2, 0.4, 0.4].map((length, j) =>
      Math.atan((disp(stations[j]!) - disp(stations[j + 1]!)) / length) * 180 / Math.PI);
    const pose = plan.pose(t, hinges);
    for (const [j, id] of hinges.entries()) {
      const value = pose.travels[id]!;
      assert.ok(Math.abs(value - (angles[j + 1]! - angles[j]!)) < 1e-12);
      peaks[j] = Math.max(peaks[j]!, Math.abs(value));
    }
  }
  for (const [i, peak] of peaks.entries()) {
    const bound = plan.turns[i]!.swing;
    assert.ok(peak <= bound && bound - peak < 0.0001);
  }
  for (const shape of [-1, [0], [0, NaN]])
    assert.equal(prepareTransverse([1], 1, 1, 0, shape, axis, frame, 0, 1), null);
});
