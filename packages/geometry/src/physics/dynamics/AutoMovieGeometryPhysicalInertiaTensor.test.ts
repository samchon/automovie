import assert from "node:assert/strict";
import { describe, it, test } from "vitest";
import * as autoMovieGeometryPhysicalInertiaTensor from "./AutoMovieGeometryPhysicalInertiaTensor";
import { physicalPrincipalAxes } from "../../internal/physical-mass-properties/physicalPrincipalAxes";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { nclose, throwsError } from "@automovie/config";
import { qunit } from "../../internal/test/archetypes/qunit";

const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const identity: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IPlacement["inertiaRotation"] = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareCompute", () => {
  it("prepares changed moments and mass while reading the current placement", () => {
    const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
      mass: 2,
      inertia: { x: 1, y: 2, z: 4 },
      centerOfMass: { x: 1, y: 2, z: 3 },
      inertiaRotation: identity,
    };
    const read = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([part]);
    const first = read([part], origin);
    const expected = [[27, -4, -6], [-4, 22, -12], [-6, -12, 14]];
    matrix(first, expected);

    const h = Math.SQRT1_2;
    part.inertiaRotation = { x: 0, y: 0, z: h, w: h };
    matrix(read([part], origin), [[28, -4, -6], [-4, 21, -12], [-6, -12, 14]]);
    part.inertia.x = 3;
    part.mass = 4;
    const updated = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([part]);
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
    const mass: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IMass = { mass: 1, inertia: origin };
    const a: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IPlacement = {
      centerOfMass: { x: 0, y: 0, z: 2 },
      inertiaRotation: identity,
    };
    const b: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IPlacement = {
      centerOfMass: { x: 1, y: 0, z: 0 },
      inertiaRotation: identity,
    };
    matrix(autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([mass, mass])([a, b], origin), [[4, 0, 0], [0, 5, 0], [0, 0, 1]]);
    matrix(autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([])([], origin), [[0, 0, 0], [0, 0, 0], [0, 0, 0]]);
  });

  it("uses the moment captured at preparation even for accessor inputs", () => {
    let moment = 2;
    const mass: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IMass = {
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
    const placed: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IPlacement = { centerOfMass: origin, inertiaRotation: identity };
    const first = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([mass])([placed], origin);
    const second = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([mass])([placed], origin);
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

describe("AutoMovieGeometryPhysicalInertiaTensor.prepareSpin", (): void => {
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
   * 4. The intrinsic spin is independent of the centre and mass when the
   *    principal moments are fixed.
   *
   * Tensor/spin absolute rounding remains 1e-12, as the existing closed-form mass
   * test; principal residuals retain its 1e-9 covariance bound. This deferred
   * regression complements the representative isotropic ring, whose diagonal
   * tensor cannot independently distinguish an off-diagonal defect.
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
    const tensorOf = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([part]);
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

    part.inertiaRotation = AutoMovieGeometryQuaternion.identity();
    const velocity: IAutoMovieVector3 = { x: 2, y: -3, z: 5 };
    const spinAt = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareSpin(part);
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
      AutoMovieGeometryQuaternion.identity(),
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
        typeof physicalPrincipalAxes
      > = physicalPrincipalAxes(tensor);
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
        const axis: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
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
            AutoMovieGeometryVector3.length(
              AutoMovieGeometryVector3.subtract(
                applied,
                AutoMovieGeometryVector3.scale(axis, i + 2),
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
      throwsError(
        (): void => {
          physicalPrincipalAxes([
            [0, 0, 0],
            [0, 0, 0],
            [0, 0, 0],
          ]);
        },
        "Invalid aggregate inertia tensor",
      ),
      "zero tensor cannot define principal axes",
    );
    assert.equal(
      throwsError(
        (): void => {
          throw new TypeError("unrelated");
        },
        "Invalid aggregate inertia tensor",
      ),
      false,
      "unrelated TypeError must not satisfy zero tensor refusal",
    );

    assert.deepEqual(
      findings,
      [],
      "dense tensor, direct spin and principal reduction retain physical values",
    );
  });

  test("varies unrelated rigid shapes, scales and axes consistently across compute and spin", (): void => {
    const rotations: readonly IAutoMovieQuaternion[] = [
      identity,
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      { x: 1 / Math.sqrt(14), y: -2 / Math.sqrt(14), z: 3 / Math.sqrt(14), w: 0 },
    ];
    const shapes: readonly autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IMass[] = [
      // Slender rod along X.
      { mass: 0.5, inertia: { x: 1e-4, y: 0.25, z: 0.25 } },
      // Flat plate normal to Z.
      { mass: 3.5, inertia: { x: 1.2, y: 2.4, z: 3.6 } },
      // Asymmetric triaxial block.
      { mass: 12, inertia: { x: 4, y: 9, z: 11 } },
    ];

    for (const scale of [1e-2, 1, 1e2]) {
      const scaledParts: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IMass[] = shapes.map(
        (shape: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IMass): autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IMass => ({
          mass: shape.mass * scale,
          inertia: {
            x: shape.inertia.x * scale * scale * scale,
            y: shape.inertia.y * scale * scale * scale,
            z: shape.inertia.z * scale * scale * scale,
          },
        }),
      );
      const placements: autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IPlacement[] = rotations.map(
        (rotation: IAutoMovieQuaternion, i: number): autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.IPlacement => ({
          centerOfMass: {
            x: (i - 1) * 1.5 * scale,
            y: (i + 0.5) * -0.75 * scale,
            z: (2 - i) * 0.5 * scale,
          },
          inertiaRotation: rotation,
        }),
      );
      const about: IAutoMovieVector3 = {
        x: 0.4 * scale,
        y: -0.9 * scale,
        z: 1.1 * scale,
      };
      const tensor: number[][] = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute(scaledParts)(
        placements,
        about,
      );
      const tol: number = 1e-11 * scale * scale * scale + 1e-12;
      for (let r: number = 0; r < 3; ++r) {
        assert.ok(tensor[r]![r]! > 0);
        for (let c: number = 0; c < 3; ++c)
          assert.ok(Math.abs(tensor[r]![c]! - tensor[c]![r]!) <= tol);
      }

      // Spin of each part at its own centre equals T_own * omega.
      const omega: IAutoMovieVector3 = { x: -1.5, y: 2.25, z: 0.75 };
      for (let i: number = 0; i < scaledParts.length; ++i) {
        const part: IAutoMovieCombinePhysicalMassProperties.IPart = {
          mass: scaledParts[i]!.mass,
          inertia: scaledParts[i]!.inertia,
          centerOfMass: placements[i]!.centerOfMass,
          inertiaRotation: placements[i]!.inertiaRotation,
        };
        const own: number[][] = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([scaledParts[i]!])(
          [placements[i]!],
          placements[i]!.centerOfMass,
        );
        const spin: IAutoMovieVector3 = autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareSpin(part)(
          placements[i]!.inertiaRotation,
          omega,
        );
        const expectedX: number =
          own[0]![0]! * omega.x + own[0]![1]! * omega.y + own[0]![2]! * omega.z;
        const expectedY: number =
          own[1]![0]! * omega.x + own[1]![1]! * omega.y + own[1]![2]! * omega.z;
        const expectedZ: number =
          own[2]![0]! * omega.x + own[2]![1]! * omega.y + own[2]![2]! * omega.z;
        assert.ok(Math.abs(spin.x - expectedX) <= tol);
        assert.ok(Math.abs(spin.y - expectedY) <= tol);
        assert.ok(Math.abs(spin.z - expectedZ) <= tol);
      }
    }

    // The spin is about the part's own centre, so neither its place nor its mass changes a bit.
    const near: IAutoMovieCombinePhysicalMassProperties.IPart = {
      mass: 2,
      inertia: { x: 1, y: 2, z: 3 },
      centerOfMass: origin,
      inertiaRotation: identity,
    };
    const far: IAutoMovieCombinePhysicalMassProperties.IPart = {
      ...near, mass: 7, centerOfMass: { x: 2 ** 60, y: -5, z: 0.1 },
    };
    const turn: IAutoMovieQuaternion = rotations[1]!;
    const velocity: IAutoMovieVector3 = { x: 1, y: -2, z: 4 };
    assert.deepEqual(autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareSpin(far)(turn, velocity), autoMovieGeometryPhysicalInertiaTensor.AutoMovieGeometryPhysicalInertiaTensor.prepareSpin(near)(turn, velocity));
  });
});
