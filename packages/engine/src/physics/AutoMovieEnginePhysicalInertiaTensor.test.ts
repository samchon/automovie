import assert from "node:assert/strict";
import { describe, it, test } from "vitest";
import {
  AutoMovieEnginePhysicalInertiaTensor,
  AutoMovieEnginePhysicalInertiaTensor as Tensor,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "../index";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { nclose, throwsError } from "@automovie/config";
import { qunit } from "../internal/test/archetypes/qunit";


const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: Tensor.IPlacement["inertiaRotation"] = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareCompute", () => {
  it("prepares changed moments and mass while reading the current placement", () => {
    const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
      mass: 2,
      inertia: { x: 1, y: 2, z: 4 },
      centerOfMass: { x: 1, y: 2, z: 3 },
      inertiaRotation: identity,
    };
    const read = Tensor.prepareCompute([part]);
    const first = read([part], origin);
    const expected = [[27, -4, -6], [-4, 22, -12], [-6, -12, 14]];
    matrix(first, expected);

    const h = Math.SQRT1_2;
    part.inertiaRotation = { x: 0, y: 0, z: h, w: h };
    matrix(read([part], origin), [[28, -4, -6], [-4, 21, -12], [-6, -12, 14]]);
    part.inertia.x = 3;
    part.mass = 4;
    const updated = Tensor.prepareCompute([part]);
    matrix(updated([part], origin), [[54, -8, -12], [-8, 43, -24], [-12, -24, 24]]);
    part.centerOfMass = { x: 1, y: 0, z: 0 };
    const reference: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const turned = [[6, 4, 0], [4, 7, 0], [0, 0, 12]];
    const current = updated([part], reference);
    matrix(current, turned);
    matrix(first, expected);
    current[0]![1] = 123;
    const replay = updated([part], reference);
    matrix(replay, turned);
    assert.notEqual(replay[0], current[0]);
    assert.equal(current[0]![1], 123);
  });

  it("combines point masses and returns zero for an empty assembly", () => {
    const mass: Tensor.IMass = { mass: 1, inertia: origin };
    const a: Tensor.IPlacement = {
      centerOfMass: { x: 0, y: 0, z: 2 },
      inertiaRotation: identity,
    };
    const b: Tensor.IPlacement = {
      centerOfMass: { x: 1, y: 0, z: 0 },
      inertiaRotation: identity,
    };
    matrix(Tensor.prepareCompute([mass, mass])([a, b], origin), [[4, 0, 0], [0, 5, 0], [0, 0, 1]]);
    matrix(Tensor.prepareCompute([])([], origin), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });

  it("uses the moment captured at preparation even for accessor inputs", () => {
    let moment = 2;
    const mass: Tensor.IMass = {
      mass: 1,
      inertia: {
        get x() {
          const value = moment;
          moment = 100;
          return value;
        },
        y: 3,
        z: 4,
      },
    };
    const placed: Tensor.IPlacement = { centerOfMass: origin, inertiaRotation: identity };
    const first = Tensor.prepareCompute([mass])([placed], origin);
    const second = Tensor.prepareCompute([mass])([placed], origin);
    matrix(first, [[2, 0, 0], [0, 3, 0], [0, 0, 4]]);
    matrix(second, [[100, 0, 0], [0, 3, 0], [0, 0, 4]]);
  });
});

function matrix(actual: readonly number[][], expected: readonly number[][]): void {
  assert.equal(actual.length, expected.length);
  for (const [i, row] of actual.entries()) {
    assert.equal(row.length, expected[i]!.length);
    for (const [j, value] of row.entries())
      assert.ok(
        Math.abs(value - expected[i]![j]!) <= 1e-12,
        `entry ${i}, ${j}: ${value} vs ${expected[i]![j]}`,
      );
  }
}

describe("AutoMovieEnginePhysicalInertiaTensor.prepareSpin", (): void => {
  /**
   * Tensor assembly, direct spin and principal reduction retain the same physical
   * rigid part under scalar work reuse and early Jacobi termination.
   *
   * A mass-2 uniform box with side lengths (sqrt(15),3,sqrt(3)) has principal
   * moments (2,3,4). The unit quaternion (1,2,2,2)/sqrt(13) gives the matrix
   * R=[[-3,-4,12],[12,3,4],[-4,12,3]]/13. Multiplication of this declared matrix
   * by diag(2,3,4) gives T=[[642,84,24],[84,379,60],[24,60,500]]/169. About a
   * point displaced by d=(1,-2,3), the parallel-axis term is
   * [[26,4,-6],[4,20,12],[-6,12,10]]. For omega=(2,-3,5), intrinsic spin is
   * (1152,-669,2368)/169. These rational values do not come from the assembly
   * kernel or another numerical diagonalization.
   *
   * Scenarios:
   *
   * 1. All nine dense rotated/shifted tensor entries match those numbers.
   *    Translating both centre and reference point changes none of them.
   * 2. Direct spin reads its supplied rotation, rather than the part's saved
   *    rotation, and matches the explicit dense product or (4,-9,20) at rest.
   *    Later calls and caller mutation of returned rows/vectors stay isolated.
   * 3. Dense and already diagonal tensors yield sorted moments (2,3,4). Returned
   *    principal axes satisfy T v=lambda v without assuming a sign for an
   *    eigenvector; a zero tensor is refused by its public contract.
   * 4. Nonfinite centre data continue to produce nonfinite tensor/spin, even for
   *    zero velocity, so eliminating an allocation cannot hide bad input.
   *
   * Tensor/spin absolute rounding remains 1e-12, as the existing closed-form mass
   * test; principal residuals retain its 1e-9 covariance bound. This deferred
   * regression complements the representative isotropic ring, whose diagonal
   * tensor cannot independently distinguish an off-diagonal defect.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Derives the physical box, rational rotation/tensor/spin, parallel-axis term, eigenvector sign freedom and existing numerical bounds.
   * @evidence contracts/development/testing.md#behavioral-verification Calls public assembly, direct spin and principal reduction, reads all tensor entries and actual eigenvectors, and probes current input and returned-data isolation plus invalid-data propagation.
   * @evidence contracts/development/testing.md#independent-expectations Uniform-box moments, the explicit rational orthogonal matrix, its hand-multiplied tensor and spin, the parallel-axis theorem and T v=lambda v give expectations without the production component kernel or a second eigensolver.
   */
  test("places dense tensors, reads spin and finds principal axes", (): void => {
    const findings: string[] = [];
    const norm: number = Math.sqrt(13);
    const rotation: IAutoMovieQuaternion = {
      x: 1 / norm,
      y: 2 / norm,
      z: 2 / norm,
      w: 2 / norm,
    };
    const about: IAutoMovieVector3 = { x: 4, y: 5, z: -6 };
    const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
      mass: 2,
      centerOfMass: { x: 5, y: 3, z: -3 },
      inertia: { x: 2, y: 3, z: 4 },
      inertiaRotation: rotation,
    };
    const intrinsic: readonly (readonly number[])[] = [
      [642 / 169, 84 / 169, 24 / 169],
      [84 / 169, 379 / 169, 60 / 169],
      [24 / 169, 60 / 169, 500 / 169],
    ];
    const expected: readonly (readonly number[])[] = [
      [642 / 169 + 26, 84 / 169 + 4, 24 / 169 - 6],
      [84 / 169 + 4, 379 / 169 + 20, 60 / 169 + 12],
      [24 / 169 - 6, 60 / 169 + 12, 500 / 169 + 10],
    ];
    function checkTensor(
      label: string,
      actual: readonly (readonly number[])[],
    ): void {
      if (
        actual.length !== 3 ||
        actual.some((row: readonly number[]): boolean => row.length !== 3)
      ) {
        findings.push(`${label}: tensor is not three by three`);
        return;
      }
      for (let i: number = 0; i < 3; i++)
        for (let j: number = 0; j < 3; j++)
          if (!nclose(actual[i]![j]!, expected[i]![j]!, 1e-12))
            findings.push(
              `${label}: tensor ${i},${j} is ${actual[i]![j]}, expected ${expected[i]![j]}`,
            );
    }
    const tensorOf = AutoMovieEnginePhysicalInertiaTensor.prepareCompute([part]);
    const first: number[][] = tensorOf([part], about);
    checkTensor("dense shifted box", first);
    if (first[0] === first[1] || first[1] === first[2] || first[0] === first[2])
      findings.push("tensor rows share mutable storage");
    const shifted: IAutoMovieCombinePhysicalMassProperties.IPart = {
      ...part,
      centerOfMass: { x: 12, y: -8, z: 2 },
    };
    checkTensor(
      "rigid translation",
      tensorOf([shifted], {
        x: 11,
        y: -6,
        z: -1,
      }),
    );
    first[0]![1] = -1;
    if (!nclose(first[1]![0]!, expected[1]![0]!, 1e-12))
      findings.push("editing one owned tensor row changed another");
    checkTensor("after returned tensor mutation", tensorOf([part], about));

    part.inertiaRotation = AutoMovieEngineQuaternion.identity();
    const velocity: IAutoMovieVector3 = { x: 2, y: -3, z: 5 };
    const spinAt = AutoMovieEnginePhysicalInertiaTensor.prepareSpin(part);
    const spin: IAutoMovieVector3 = spinAt(rotation, velocity);
    function checkSpin(label: string, actual: IAutoMovieVector3): void {
      if (
        !(
          nclose(actual.x, 1152 / 169, 1e-12) &&
          nclose(actual.y, -669 / 169, 1e-12) &&
          nclose(actual.z, 2368 / 169, 1e-12)
        )
      )
        findings.push(`${label}: spin is ${JSON.stringify(actual)}`);
    }
    checkSpin("supplied dense principal rotation", spin);
    const straight: IAutoMovieVector3 = spinAt(
      AutoMovieEngineQuaternion.identity(),
      velocity,
    );
    if (
      !(
        nclose(straight.x, 4, 1e-12) &&
        nclose(straight.y, -9, 1e-12) &&
        nclose(straight.z, 20, 1e-12)
      )
    )
      findings.push("rest-frame spin does not equal diag(2,3,4) omega");
    checkSpin("a later call preserves earlier spin", spin);
    spin.x = -1;
    spin.y = Infinity;
    spin.z = -Infinity;
    checkSpin("after returned spin mutation", spinAt(rotation, velocity));

    for (const dense of [true, false]) {
      const tensor: number[][] = dense
        ? intrinsic.map((row: readonly number[]): number[] => [...row])
        : [
            [4, 0, 0],
            [0, 2, 0],
            [0, 0, 3],
          ];
      const principal: ReturnType<
        typeof AutoMovieEnginePhysics.physicalPrincipalAxes
      > = AutoMovieEnginePhysics.physicalPrincipalAxes(tensor);
      const moments: readonly number[] = [
        principal.moments.x,
        principal.moments.y,
        principal.moments.z,
      ];
      if (
        !(
          moments.every((value: number, i: number): boolean =>
            nclose(value, i + 2, 1e-12),
          ) && qunit(principal.rotation)
        )
      )
        findings.push(
          `${dense ? "dense" : "diagonal"} principal moments or frame are invalid`,
        );
      const basis: readonly IAutoMovieVector3[] = [
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
      ];
      for (let i: number = 0; i < 3; i++) {
        const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          principal.rotation,
          basis[i]!,
        );
        const applied: IAutoMovieVector3 = dense
          ? {
              x: (642 * axis.x + 84 * axis.y + 24 * axis.z) / 169,
              y: (84 * axis.x + 379 * axis.y + 60 * axis.z) / 169,
              z: (24 * axis.x + 60 * axis.y + 500 * axis.z) / 169,
            }
          : { x: 4 * axis.x, y: 2 * axis.y, z: 3 * axis.z };
        if (
          !(
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(
                applied,
                AutoMovieEngineVector3.scale(axis, i + 2),
              ),
            ) <= 1e-9
          )
        )
          findings.push(
            `${dense ? "dense" : "diagonal"} principal axis ${i} violates its independent eigenvector equation`,
          );
      }
    }
    assert.ok(
      throwsError((): void => {
        AutoMovieEnginePhysics.physicalPrincipalAxes([
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ]);
      }),
      "zero tensor cannot define principal axes",
    );

    assert.deepEqual(
      findings,
      [],
      "dense tensor, direct spin and principal reduction retain physical values",
    );
  });
});
