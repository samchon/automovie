import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { combineMassProperties } from "./combineMassProperties";

describe("combineMassProperties", () => {
  const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
    mass: 2,
    centerOfMass: point(),
    inertia: point(1, 2, 3),
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  it("adds the parallel-axis contribution about the combined centre", () => {
    // Two 2 kg parts at x = ±1 add m·d² = 2 to Iyy and Izz each.
    const result = combineMassProperties([
      { ...part, centerOfMass: point(-1) },
      { ...part, centerOfMass: point(1) },
    ]);
    assert.equal(result.mass, 4);
    assert.deepEqual(result.centerOfMass, point());
    vector(result.inertia, point(2, 8, 10));
  });

  it("retains a compound principal rotation across inertia scales", () => {
    // The world tensor R·diag(1, 2, 3)·Rᵀ of the quaternion below, by hand.
    const h = Math.SQRT1_2;
    const rotation: IAutoMovieQuaternion = {
      x: h / 2,
      y: (1 - h) / 2,
      z: h / 2,
      w: (1 + h) / 2,
    };
    const expected: readonly IAutoMovieVector3[] = [
      point(1.75, -0.75, h / 2),
      point(-0.75, 1.75, -h / 2),
      point(h / 2, -h / 2, 2.5),
    ];
    const coordinates = ["x", "y", "z"] as const;
    for (const scale of [1e-20, 1, 1e20]) {
      const result = combineMassProperties([
        { ...part, inertia: point(scale, 2 * scale, 3 * scale), inertiaRotation: rotation },
      ]);
      const axes = [point(1), point(0, 1), point(0, 0, 1)].map((axis) =>
        rotate(result.inertiaRotation, axis),
      );
      for (const [i, row] of coordinates.entries())
        for (const column of coordinates)
          close(
            coordinates.reduce((sum, moment, j) => {
              const axis = axes[j]!;
              return sum + (result.inertia[moment] / scale) * axis[row] * axis[column];
            }, 0),
            expected[i]![column],
          );
    }
  });

  it("keeps a finite weighted centre when the unnormalized products overflow", () => {
    const heavy: IAutoMovieCombinePhysicalMassProperties.IPart = {
      ...part,
      mass: 1e200,
      centerOfMass: point(1e200, -1e200, 0.5e200),
    };
    const result = combineMassProperties([heavy, heavy]);
    assert.equal(result.mass, 2e200);
    vector(result.centerOfMass, heavy.centerOfMass, 1e188);
    vector(result.inertia, point(2, 4, 6));
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

/** v' = v + w·t + q×t with t = 2 q×v, the unit-quaternion rotation in closed form. */
function rotate(q: IAutoMovieQuaternion, v: IAutoMovieVector3): IAutoMovieVector3 {
  const t = point(
    2 * (q.y * v.z - q.z * v.y),
    2 * (q.z * v.x - q.x * v.z),
    2 * (q.x * v.y - q.y * v.x),
  );
  return point(
    v.x + q.w * t.x + (q.y * t.z - q.z * t.y),
    v.y + q.w * t.y + (q.z * t.x - q.x * t.z),
    v.z + q.w * t.z + (q.x * t.y - q.y * t.x),
  );
}

function close(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}

function vector(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance = 1e-12): void {
  close(actual.x, expected.x, tolerance);
  close(actual.y, expected.y, tolerance);
  close(actual.z, expected.z, tolerance);
}
