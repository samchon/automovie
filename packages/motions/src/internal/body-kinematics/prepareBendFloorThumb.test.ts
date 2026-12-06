import { AutoMovieEngineBoneIndex, AutoMovieEngineKinematics } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { prepareBendFloorThumb } from "./prepareBendFloorThumb";

describe("prepareBendFloorThumb", async () => {
  const body = await humanFixtureBody("m-average");
  const stance = prepareStandStance(body);

  test("reads only the hand's own shape, whatever the root and heading", () => {
    const thumb = prepareBendFloorThumb(body, "left");
    assert.ok(nclose(thumb(stance({ x: 2, y: 0, z: -1 }, 70, {})), thumb(stance({ x: 0, y: 0, z: 0 }, 0, {})), 1e-9));
  });

  test("keeps the turned metacarpal within its twist range", () => {
    const range = AutoMovieEngineKinematics.getConstraint(
      "rightThumbMetacarpal",
      body.bones[AutoMovieEngineBoneIndex.rightThumbMetacarpal]?.constraint ?? null,
    )?.twist;
    const twist: number = prepareBendFloorThumb(body, "right")(stance({ x: 0, y: 0, z: 0 }, 0, {}));
    if (range === null || range === undefined) return assert.equal(twist, 0);
    const turned: number = HumanHandShape("right", "flat").rightThumbMetacarpal![2] + twist;
    assert.ok(turned >= range.min - 1e-9 && turned <= range.max + 1e-9);
  });
});
