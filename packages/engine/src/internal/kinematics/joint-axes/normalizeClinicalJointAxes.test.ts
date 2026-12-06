import type { IAutoMovieJointAxes } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizeClinicalJointAxes } from "./normalizeClinicalJointAxes";

const AXES: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};

describe("normalizeClinicalJointAxes", () => {
  test("scales each axis to unit length and keeps a declared placement and order", () => {
    const unit = normalizeClinicalJointAxes(
      {
        flexion: { x: 0, y: 0, z: -4 },
        abduction: { x: 3, y: 0, z: 0 },
        twist: { x: 0, y: 2, z: 0 },
        twistPlacement: "distal",
      },
      "axes",
    );
    assert.deepEqual(unit, {
      flexion: { x: 0, y: 0, z: -1 },
      abduction: { x: 1, y: 0, z: 0 },
      twist: { x: 0, y: 1, z: 0 },
      twistPlacement: "distal",
    });
  });

  test("throws the first issue under the caller's path and error type", () => {
    class Refusal extends Error {}
    assert.throws(
      () =>
        normalizeClinicalJointAxes(
          {
            flexion: { x: 1, y: 0, z: 0 },
            abduction: { x: 1, y: 0, z: 0 },
            twist: { x: 0, y: 0, z: 0 },
          },
          "rig.axes",
          Refusal,
        ),
      (error: unknown) => error instanceof Refusal && error.message.startsWith("rig.axes"),
    );
  });

  test("reads changed axes and metadata on every call", () => {
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 2, y: 0, z: 0 },
      abduction: { x: 0, y: 4, z: 0 },
      twist: { x: 0, y: 0, z: 8 },
      twistPlacement: "distal",
      rotationOrder: "flexion-abduction-twist",
    };
    assert.deepEqual(normalizeClinicalJointAxes(axes, "arm"), {
      ...AXES,
      twistPlacement: "distal",
      rotationOrder: "flexion-abduction-twist",
    });
    axes.twist.z = -8;
    delete axes.twistPlacement;
    delete axes.rotationOrder;
    assert.deepEqual(normalizeClinicalJointAxes(axes, "arm"), { ...AXES, twist: { x: 0, y: 0, z: -1 } });
    axes.twist.z = 0;
    assert.throws(() => normalizeClinicalJointAxes(axes, "wrist"), /wrist\.twist/);
  });
});
