import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { prepareHumanArticulatedFootHeight } from "./prepareHumanArticulatedFootHeight";
import { prepareHumanFootHeight } from "./prepareHumanFootHeight";

describe("prepareHumanArticulatedFootHeight", async () => {
  const body = await humanFixtureBody("m-average");
  const pitched = {
    ankle: { x: 0, y: 0.1, z: 0 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20),
  };

  test("reads the same height as a fixed-toe read at every toe angle", () => {
    for (const point of ["heel", "toe", "mtp"] as const) {
      const read = prepareHumanArticulatedFootHeight(body, "right", point);
      for (const toes of [0, 15, 40])
        assert.equal(read(toes)(pitched), prepareHumanFootHeight(body, "right", point, toes)(pitched), `${point} ${toes}`);
    }
  });
});
