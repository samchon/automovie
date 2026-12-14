import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";
import { prepareAxisAngle } from "../../rotation/quaternion/prepareAxisAngle";
import type { IPreparedJointConvention } from "./IPreparedJointConvention";
import { prepareAdmitPreparedJointInto } from "./prepareAdmitPreparedJointInto";

function referenceAdmit(
  convention: IPreparedJointConvention,
  flexion: number | null,
  abduction: number | null,
  twist: number | null,
): IAutoMovieQuaternion {
  const basis: IAutoMovieJointAxes = convention.basis;
  const frame: IAutoMovieRestFrame | undefined = convention.frame;
  const rF: number =
    flexion === null
      ? 0
      : frame?.flexion !== undefined
        ? (flexion - frame.flexion.neutral) / frame.flexion.sign
        : flexion;
  const rA: number =
    abduction === null
      ? 0
      : frame?.abduction !== undefined
        ? (abduction - frame.abduction.neutral) / frame.abduction.sign
        : abduction;
  const rT: number =
    twist === null
      ? 0
      : frame?.twist !== undefined
        ? (twist - frame.twist.neutral) / frame.twist.sign
        : twist;

  const qF: IAutoMovieQuaternion = prepareAxisAngle(basis.flexion)(rF);
  const qA: IAutoMovieQuaternion = prepareAxisAngle(basis.abduction)(rA);
  const qT: IAutoMovieQuaternion = prepareAxisAngle(basis.twist)(rT);

  if (basis.rotationOrder === "flexion-abduction-twist")
    return multiply(qF, multiply(qA, qT));
  if (basis.twistPlacement === "distal") return multiply(qA, multiply(qF, qT));
  return multiply(qT, multiply(qA, qF));
}

function assertBitExactSlice(
  rows: Float64Array,
  at: number,
  expected: IAutoMovieQuaternion,
  label: string,
): void {
  const keys = ["x", "y", "z", "w"] as const;
  for (let i: number = 0; i < 4; ++i) {
    const actual: number = rows[at + i]!;
    const want: number = expected[keys[i]!];
    assert.ok(
      Object.is(actual, want),
      `${label}.${keys[i]}: expected ${want} (${Object.is(want, -0) ? "-0" : "+"}), got ${actual} (${Object.is(actual, -0) ? "-0" : "+"})`,
    );
  }
}

describe("prepareAdmitPreparedJointInto", () => {
  test("matches direct axis-angle Hamilton products bit-for-bit across all orders, active subsets, signed zeros and negative-w turns", () => {
    const conventions: readonly { name: string; convention: IPreparedJointConvention }[] = [
      {
        name: "fat-unit-signed-axes",
        convention: {
          axes: {
            flexion: { x: -1, y: 0, z: 0 },
            abduction: { x: 0, y: 1, z: -0 },
            twist: { x: 0, y: 0, z: -1 },
            rotationOrder: "flexion-abduction-twist",
          },
          basis: {
            flexion: { x: -1, y: 0, z: 0 },
            abduction: { x: 0, y: 1, z: -0 },
            twist: { x: 0, y: 0, z: -1 },
            rotationOrder: "flexion-abduction-twist",
          },
          frame: {
            flexion: { neutral: 10, sign: -1 },
            abduction: { neutral: -5, sign: 1 },
            twist: { neutral: 0, sign: -1 },
          },
        },
      },
      {
        name: "aft-distal-scaled-axes",
        convention: {
          axes: {
            flexion: { x: 2, y: -1, z: 0.5 },
            abduction: { x: 0, y: 3, z: -2 },
            twist: { x: -1, y: 0, z: 4 },
            twistPlacement: "distal",
          },
          basis: {
            flexion: { x: 2, y: -1, z: 0.5 },
            abduction: { x: 0, y: 3, z: -2 },
            twist: { x: -1, y: 0, z: 4 },
            twistPlacement: "distal",
          },
          frame: undefined,
        },
      },
      {
        name: "aft-proximal-with-zero-axis",
        convention: {
          axes: {
            flexion: { x: 1, y: 0, z: 0 },
            abduction: { x: 0, y: 0, z: 0 },
            twist: { x: 0, y: 0, z: 1 },
            twistPlacement: "proximal",
          },
          basis: {
            flexion: { x: 1, y: 0, z: 0 },
            abduction: { x: 0, y: 0, z: 0 },
            twist: { x: 0, y: 0, z: 1 },
            twistPlacement: "proximal",
          },
          frame: undefined,
        },
      },
    ];

    const triples: readonly (readonly [number | null, number | null, number | null])[] = [
      [null, null, null],
      [0, 0, 0],
      [-0, 0, 0],
      [0, -0, 0],
      [0, 0, -0],
      [45, 0, 0],
      [0, -30, 0],
      [0, 0, 60],
      [25, -40, 0],
      [25, 0, 75],
      [0, -40, 75],
      [25, -40, 75],
      // Negative cos(half) branches (|angle| > 180°).
      [240, 0, 0],
      [0, 210, 0],
      [0, 0, -225],
      [240, -195, 210],
    ];

    const rows: Float64Array = new Float64Array(12);
    for (const { name, convention } of conventions) {
      const admit = prepareAdmitPreparedJointInto(convention);
      for (const [f, a, t] of triples) {
        rows.fill(99);
        admit(rows, 4, f, a, t);
        const expected: IAutoMovieQuaternion = referenceAdmit(convention, f, a, t);
        assertBitExactSlice(rows, 4, expected, `${name}(${f},${a},${t})`);
        // Neighboring slots stay untouched.
        for (const guard of [0, 1, 2, 3, 8, 9, 10, 11])
          assert.equal(rows[guard], 99);
      }
    }
  });

  test("ignores negative offsets and isolates consecutive calls after NaN and extreme inputs", () => {
    const basis: IAutoMovieJointAxes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
    };
    const convention: IPreparedJointConvention = {
      axes: basis,
      basis,
      frame: undefined,
    };
    const admit = prepareAdmitPreparedJointInto(convention);
    const rows: Float64Array = Float64Array.of(7, 8, 9, 10);

    admit(rows, -1, 45, 30, 15);
    assert.deepEqual([...rows], [7, 8, 9, 10]);

    admit(rows, 0, Number.NaN, 1e12, -Infinity);
    assert.ok(Number.isNaN(rows[0]!));

    admit(rows, 0, 30, -15, 60);
    assertBitExactSlice(rows, 0, referenceAdmit(convention, 30, -15, 60), "after-nan");
  });
});
