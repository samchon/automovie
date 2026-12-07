import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import { prepareHumanPlacedJoint } from "./prepareHumanPlacedJoint";

describe("prepareHumanPlacedJoint", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("resolves trunk-carried joint world positions and tracks root translation and forward pitch", () => {
    const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);
    const readLeftShoulder = prepareHumanPlacedJoint(body, "leftUpperArm");
    const readRightShoulder = prepareHumanPlacedJoint(body, "rightUpperArm");

    const left = readLeftShoulder(stand);
    const right = readRightShoulder(stand);
    assert.ok(left.x > 0 && right.x < 0);
    assert.ok(Math.abs(left.x + right.x) <= 1e-6);

    const shifted = readLeftShoulder({
      ...stand,
      root: { x: stand.root.x + 1.2, y: stand.root.y + 0.3, z: stand.root.z - 0.5 },
    });
    assert.ok(
      vclose(shifted, { x: left.x + 1.2, y: left.y + 0.3, z: left.z - 0.5 }, 1e-12),
    );

    const pitched = readLeftShoulder({ ...stand, pitch: stand.pitch + 20 });
    assert.ok(pitched.z > left.z + 0.05);
  });
});
