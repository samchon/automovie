import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { HUMANOID_JOINT_AXES } from "./HUMANOID_JOINT_AXES";
import { measureShoulderBorder } from "./measureShoulderBorder";

test("both sides of every stored ray bracket Chen's boundary within one millionth of a degree", async () => {
  const { HUMAN_SHOULDER_BORDER } = await import("./HUMAN_SHOULDER_BORDER");
  // Chen 1986, Tables 3.1 and 3.3. Rotate the measured frame about
  // its vertical and lateral axes, then sum the five powers directly.
  const polar = AutoMovieGeometryMath.radians(79.08);
  const bearing = AutoMovieGeometryMath.radians(59.29);
  const means = [1.49896, -0.09266, -0.24693, -0.29213, 0.18903, 0.58438, 0.45450, 0.00604, -0.43012, -0.46720];
  const variances = [0.03091, 0.00232, 0.01395, 0.02770, 0.04548, 0.04255, 0.01727, 0.08065, 0.04394, 0.09848];
  for (const [ray, end] of HUMAN_SHOULDER_BORDER.left.entries()) {
    const azimuth = AutoMovieGeometryMath.radians(ray);
    const margin = (swing: number): number => {
      const angle = AutoMovieGeometryMath.radians(swing);
      const x = AutoMovieGeometryMath.sin(angle) * AutoMovieGeometryMath.sin(azimuth);
      const y = AutoMovieGeometryMath.cos(angle);
      const z = -AutoMovieGeometryMath.sin(angle) * AutoMovieGeometryMath.cos(azimuth);
      const radial = x * AutoMovieGeometryMath.cos(bearing) + y * AutoMovieGeometryMath.sin(bearing);
      const around = AutoMovieGeometryMath.atan2(y * AutoMovieGeometryMath.cos(bearing) - x * AutoMovieGeometryMath.sin(bearing),
        radial * AutoMovieGeometryMath.cos(polar) - z * AutoMovieGeometryMath.sin(polar));
      const axial = radial * AutoMovieGeometryMath.sin(polar) + z * AutoMovieGeometryMath.cos(polar);
      let mean = 0;
      let variance = 0;
      let power = 1;
      for (let i = 0; i < means.length; i += 2) {
        const odd = power * AutoMovieGeometryMath.sin(around);
        mean += power * means[i]! + odd * means[i + 1]!;
        variance += power * power * variances[i]! + odd * odd * variances[i + 1]!;
        power *= AutoMovieGeometryMath.cos(around);
      }
      return axial - AutoMovieGeometryMath.cos(mean + Math.sqrt(variance));
    };
    assert.ok(margin(end - 1e-6) > 0 && margin(end + 1e-6) < 0, String(ray));
    assert.equal(HUMAN_SHOULDER_BORDER.right[(ray + 180) % 360], end);
  }
});

test("unrelated joint limits do not solve the shoulder and both frozen sides reproduce all measured rays", async () => {
  // Measure the variance arguments of the actual Chen boundary in this
  // process. Count those evaluations independently of other joint imports.
  const root = vi.spyOn(Math, "sqrt");
  try {
    let samples = 0;
    const target = measureShoulderBorder(HUMANOID_JOINT_AXES.leftUpperArm!, () => {
      ++samples;
    });
    const variances = new Set(root.mock.calls.map(([value]) => value)
      .filter((value) => value > 0.03 && value < 0.3));
    assert.ok(samples >= 360 && variances.size >= 360);
    root.mockClear();
    const { HUMAN_JOINT_LIMITS } = await import("./HUMAN_JOINT_LIMITS");
    const work = [16, 32].map((count) => {
      for (let i = 0; i < count; ++i) {
        assert.equal(HUMAN_JOINT_LIMITS.leftUpperLeg!.swingDeg, 120);
        assert.equal(HUMAN_JOINT_LIMITS.rightUpperLeg!.swingDeg, 120);
      }
      const initial = root.mock.calls.filter(([value]) => variances.has(value)).length;
      for (const side of ["right", "left", "right"] as const) {
        const border = HUMAN_JOINT_LIMITS[`${side}UpperArm`]!.swingTwist!.border!;
        assert.equal(border.length, 360);
        assert.deepEqual(border, target[side]);
      }
      return [initial, root.mock.calls.filter(([value]) => variances.has(value)).length];
    });
    assert.deepEqual(work, [[0, 0], [0, 0]]);
    for (const side of ["left", "right"] as const)
      assert.ok(Object.isFrozen(HUMAN_JOINT_LIMITS[`${side}UpperArm`]!.swingTwist!.border));
  } finally {
    root.mockRestore();
  }
});
