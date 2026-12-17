import assert from "node:assert/strict";

import { test } from "vitest";

import { humanHeadEarRidgeOf } from "../head-ear-ridge/humanHeadEarRidgeOf";
import { humanHeadEarRidgePort } from "../head-ear-ridge/humanHeadEarRidgePort";

test("a fork supplies derivatives of its moving section on both sides of a cap station", () => {
  const stem = humanHeadEarRidgeOf(
    "stem", [[0, 0, 0], [0, 3, 0], [0, 6, 0]], [1, 0, 0], 1, 1, { end: "fork" },
  );
  const branch = humanHeadEarRidgeOf(
    "branch", [[0, 6, 0], [1, 10, 2], [0, 14, 4]], [1, 0, 0], 1, 1,
    { start: humanHeadEarRidgePort(stem, "fork") },
  );
  const { axis, stations } = branch;
  // The cap boundary is an evaluation site, halfway between two path knots.
  // Test the outgoing side of the last interior C2 knot separately.
  const knot = branch.coordinates[0].knots.at(-2)!.station;
  assert.ok(knot < stations.at(-2)!);
  const step = 1e-4;
  const outgoing = axis.jet?.(knot);
  const next = axis.jet?.(knot + step);
  const further = axis.jet?.(knot + 2 * step);
  assert.ok(outgoing && next && further);
  for (const key of ["origin", "u", "v"] as const)
    for (let i = 0; i < 3; i++) {
      const derivative = (4 * next.first[key][i]! - further.first[key][i]! -
        3 * outgoing.first[key][i]!) / (2 * step);
      assert.ok(Math.abs(derivative - outgoing.second[key][i]!) < 1e-7);
    }
  for (const offset of [-0.1, 0, 0.1]) {
    const station = stations.at(-2)! + offset;
    const jet = axis.jet?.(station);
    assert.ok(jet);
    const before = axis.at(station - step);
    const after = axis.at(station + step);
    const frame = axis.at(station);
    for (const key of ["origin", "u", "v"] as const)
      for (let i = 0; i < 3; i++) {
        const centre = frame[key][i]!;
        const a = before[key][i]!;
        const b = after[key][i]!;
        assert.ok(Math.abs(centre - jet.value[key][i]!) < 1e-12);
        assert.ok(Math.abs((b - a) / (2 * step) - jet.first[key][i]!) < 1e-7);
        assert.ok(Math.abs((a + b - 2 * centre) / (step * step) - jet.second[key][i]!) < 1e-6);
      }
  }
});
