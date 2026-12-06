import type { IAutoMovieJointAxes } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { copyJointAxes } from "./copyJointAxes";

describe("copyJointAxes", () => {
  test("copies each axis apart from its input and keeps declared metadata only", () => {
    const axes: IAutoMovieJointAxes = {
      flexion: { x: 1, y: 0, z: 0 },
      abduction: { x: 0, y: 1, z: 0 },
      twist: { x: 0, y: 0, z: 1 },
      twistPlacement: "distal",
    };
    const copied = copyJointAxes(axes);
    assert.deepEqual(copied, axes);
    assert.notEqual(copied.flexion, axes.flexion);
    axes.twist.z = -1;
    assert.equal(copied.twist.z, 1);
    assert.equal("rotationOrder" in copied, false);
  });
});
