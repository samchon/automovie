import type { IAutoMovieJointAxes } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { normalizeClinicalJointAxes } from "./normalizeClinicalJointAxes";
import { validateClinicalJointAxesBasis } from "./validateClinicalJointAxesBasis";

describe("validateClinicalJointAxesBasis", () => {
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
});
