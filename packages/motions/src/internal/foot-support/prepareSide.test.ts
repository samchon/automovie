import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { HUMAN_FOOT_BEARING } from "./HUMAN_FOOT_BEARING";
import { prepareSide } from "./prepareSide";

describe("prepareSide", async () => {
  const body = await humanFixtureBody("m-average");
  const bones = preparePoseBones(body)({ skeleton: body.skeleton.id, root: null, joints: [] });
  const side = prepareSide(body, "left");

  test("keeps the outline points within the bearing band above the lowest", () => {
    const base = side.base(bones);
    assert.ok(base.length > 0);
    const low: number = Math.min(...base.map((point) => point.y));
    for (const point of base) assert.ok(point.y <= low + HUMAN_FOOT_BEARING);
  });

  test("measures the band by the given clearance instead of the height", () => {
    // A clearance that rises toward the toes keeps only the rearmost band.
    const base = side.base(bones, (point) => point.z);
    const low: number = Math.min(...base.map((point) => point.z));
    for (const point of base) assert.ok(point.z <= low + HUMAN_FOOT_BEARING);
  });
});
