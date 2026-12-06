import type { IAutoMovieJointAxes } from "@automovie/interface";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizeClinicalJointAxes } from "./normalizeClinicalJointAxes";
import { validateClinicalJointAxesBasis } from "./validateClinicalJointAxesBasis";

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

describe("validateClinicalJointAxesBasis", () => {
  test("admits a scaled orthogonal basis with metadata", (): void => {
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 2, y: 0, z: 0 },
      abduction: { x: 0, y: 4, z: 0 },
      twist: { x: 0, y: 0, z: 8 },
      twistPlacement: "distal",
      rotationOrder: "flexion-abduction-twist",
    };
    assert.deepEqual(validateClinicalJointAxesBasis(axes, "arm"), []);
  });

  test("reports missing axes in clinical order without an orthogonality issue", (): void => {
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 0, y: 0, z: 0 },
      abduction: { x: 2, y: 0, z: 0 },
      twist: { x: 0, y: 0, z: 0 },
    };

    assert.deepEqual(
      validateClinicalJointAxesBasis(axes, "wrist").map(({ path }) => path),
      ["wrist.flexion", "wrist.twist"],
    );
  });

  test("reports the geometry defect before the rotation-order conflict", (): void => {
    class AxisRefusal extends Error {}

    const axes: IAutoMovieJointAxes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 2, y: 0, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
      rotationOrder: "flexion-abduction-twist",
      twistPlacement: "proximal",
    };

    assert.deepEqual(
      validateClinicalJointAxesBasis(axes, "wrist").map(({ path }) => path),
      ["wrist.abduction", "wrist.twistPlacement"],
    );
    assert.throws(
      () => normalizeClinicalJointAxes(axes, "wrist", AxisRefusal),
      (error: unknown) =>
        error instanceof AxisRefusal &&
        error.message === "wrist.abduction flexion and abduction axes must be orthogonal",
    );
  });

  const refused: readonly {
    name: string;
    axes: IAutoMovieJointAxes;
    field: string;
  }[] = [
    {
      name: "zero direction",
      axes: { ...AXES, flexion: { x: 0, y: 0, z: 0 } },
      field: "flexion",
    },
    {
      name: "skewed direction",
      axes: { ...AXES, twist: { x: 1, y: 0, z: 1 } },
      field: "twist",
    },
    {
      name: "proximal twist with the fixed rotation order",
      axes: {
        ...AXES,
        twistPlacement: "proximal",
        rotationOrder: "flexion-abduction-twist",
      },
      field: "twistPlacement",
    },
  ];
  for (const { name, axes, field } of refused)
    test(`locates a ${name}`, () => {
      assert.deepEqual(
        validateClinicalJointAxesBasis(axes, "arm").map(
          ({ path }) => path,
        ),
        [`arm.${field}`],
      );
    });
});
