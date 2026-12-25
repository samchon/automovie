import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";
import { quaternionNormalizationDivisor } from "../quaternionNormalizationDivisor";
import { DEG2RAD } from "./DEG2RAD";
import { axisAngle } from "./axisAngle";
import { prepareAxisAngle } from "./prepareAxisAngle";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    // Two ulps of one: sin, cos and the axis division each round once.
    assert.ok(Math.abs(q[key] - expected[key]) <= 2 * Number.EPSILON, `${key}: ${q[key]}`);
};

const bitExact = (
  actual: IAutoMovieQuaternion,
  expected: IAutoMovieQuaternion,
  label: string,
): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(
      Object.is(actual[key], expected[key]),
      `${label}.${key}: expected ${expected[key]} (${Object.is(expected[key], -0) ? "-0" : "+"}), got ${actual[key]} (${Object.is(actual[key], -0) ? "-0" : "+"})`,
    );
};

function referenceAxisAngle(
  axis: IAutoMovieVector3,
  angleDeg: number,
): IAutoMovieQuaternion {
  const divisor: number = quaternionNormalizationDivisor(axis.x, axis.y, axis.z);
  const dx: number = axis.x / divisor;
  const dy: number = axis.y / divisor;
  const dz: number = axis.z / divisor;
  const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (length === 0) return { x: 0, y: 0, z: 0, w: 1 };
  const half: number = (angleDeg * DEG2RAD) / 2;
  const s: number = sinBinary64(half) / length;
  return {
    x: dx * s,
    y: dy * s,
    z: dz * s,
    w: cosBinary64(half),
  };
}

describe("prepareAxisAngle", () => {
  test("builds the half-angle rotation about a scaled axis", () => {
    // A quarter turn about +Z: (0, 0, sin 45°, cos 45°).
    near(prepareAxisAngle({ x: 0, y: 0, z: 2 })(90), {
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    });
  });

  test("turns negatively for a negative angle", () => {
    near(prepareAxisAngle({ x: 3, y: 0, z: 0 })(-180), { x: -1, y: 0, z: 0, w: 0 });
  });

  test("snapshots the axis", () => {
    const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const turn: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle(axis);
    axis.y = 0;
    axis.x = 1;
    near(turn(180), { x: 0, y: 1, z: 0, w: 0 });
  });

  test("returns fresh identities for a zero axis", () => {
    const turn: (angleDeg: number) => IAutoMovieQuaternion = prepareAxisAngle({
      x: 0,
      y: 0,
      z: 0,
    });
    assert.deepEqual(turn(45), { x: 0, y: 0, z: 0, w: 1 });
    assert.notEqual(turn(45), turn(45));
  });

  test("keeps a huge axis representable", () => {
    near(prepareAxisAngle({ x: 1e300, y: 1e300, z: 0 })(180), {
      x: Math.SQRT1_2,
      y: Math.SQRT1_2,
      z: 0,
      w: 0,
    });
  });

  test("preserves bit-exact IEEE 754 parity including signed zero across unit, scaled, tiny and huge axes", () => {
    const axes: readonly IAutoMovieVector3[] = [
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: -0 },
      { x: 0, y: -1, z: 0 },
      { x: 2, y: -3, z: 5 },
      { x: -0.25, y: -0, z: 0.75 },
      { x: 1e-300, y: -2e-300, z: 0 },
      { x: 1e300, y: -1e300, z: 0 },
      { x: 0, y: -0, z: 0 },
    ];
    const angles: readonly number[] = [0, -0, 17.3, -123.456, 180, -180, 360];
    for (const axis of axes) {
      const turn = prepareAxisAngle(axis);
      for (const angle of angles) {
        const expected: IAutoMovieQuaternion = referenceAxisAngle(axis, angle);
        for (const actual of [turn(angle), axisAngle(axis, angle)])
          bitExact(
            actual,
            expected,
            `axis(${axis.x},${axis.y},${axis.z})@deg(${Object.is(angle, -0) ? "-0" : angle})`,
          );
      }
    }
  });
});
