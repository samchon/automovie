import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILimbCandidate } from "./ILimbCandidate";
import type { ILimbFailure } from "./ILimbFailure";
import type { ILimbTarget } from "./ILimbTarget";
import { prepareLimbAim } from "./prepareLimbAim";
import { prepareLimbIK } from "./prepareLimbIK";

const target: ILimbTarget = {
  point: { x: 1, y: 0, z: 0 }, pole: { x: 0, y: 1, z: 0 },
  twistRadians: 0, weight: 1,
};

test("a unit equilateral reach and its outer limit preserve both bone lengths", () => {
  const solver: ReturnType<typeof prepareLimbIK> = prepareLimbIK(target.point, target.point);
  assert.ok(solver.success);
  for (const x of [1, 3, 2, 1]) {
    const result: ILimbCandidate | ILimbFailure = solver.solve({ ...target, point: { x, y: 0, z: 0 } });
    assert.ok(result.success);
    // Unit-scale triangle with two quaternion products. Compare to the analytic apex.
    assert.ok(nclose(result.middle.y, x === 1 ? Math.sqrt(3) / 2 : 0, 1e-14));
    assert.ok(nclose(result.end.x, Math.min(2, x), 1e-14));
    assert.ok(nclose(result.positionError, x === 3 ? 1 : 0, 1e-14));
  }
  assert.ok(!solver.solve({ ...target, pole: target.point }).success);
  const partial: ILimbCandidate | ILimbFailure = solver.solve({ ...target, weight: 0.5 });
  assert.ok(partial.success && partial.positionError > 0 && partial.reachError === 0);
});

test("a locked hinge can miss a reachable target and a ray cannot hit behind its origin", () => {
  const solver: ReturnType<typeof prepareLimbIK> = prepareLimbIK(target.point, target.point, {
    axis: { x: 0, y: 0, z: 1 }, branch: -1, minimum: 0, maximum: 0,
  });
  assert.ok(solver.success);
  const result: ILimbCandidate | ILimbFailure = solver.solve(target);
  assert.ok(result.success && result.limited && result.reachError === 0);
  assert.ok(nclose(result.positionError, 1, 0));
  const ray: ReturnType<typeof prepareLimbAim> = prepareLimbAim(
    target.point, target.pole, { x: 2, y: 0, z: 0 },
  );
  assert.ok(ray.success && !ray.solve(target).success);
  const ahead: ReturnType<typeof ray.solve> = ray.solve({ ...target, point: { x: 3, y: 0, z: 0 } });
  assert.ok(ahead.success && nclose(ahead.rayDistance, 1, 0));
});
