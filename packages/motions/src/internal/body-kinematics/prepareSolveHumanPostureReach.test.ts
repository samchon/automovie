import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareSolveHumanPostureReach } from "./prepareSolveHumanPostureReach";

describe("prepareSolveHumanPostureReach", async () => {
  const body = await humanFixtureBody("m-average");
  const { thigh, shank } = body.measure;
  const reach = prepareSolveHumanPostureReach(body);

  test("reaches thigh plus shank straight and their law-of-cosines chord at a knee angle", () => {
    assert.ok(nclose(reach(0).limit, thigh + shank, 1e-12));
    assert.ok(nclose(reach(90).limit, Math.hypot(thigh, shank), 1e-12));
    assert.ok(nclose(reach(90).limitSquared, thigh * thigh + shank * shank, 1e-12));
  });

  test("gives no stride width without a step, and none for a straight leg's short step", () => {
    assert.equal(reach(30).width, 0);
    assert.equal(reach(0, 0).width, 0);
  });

  test("widens with the step and narrows with the knee's shortening", () => {
    assert.ok(reach(0, 2).width > reach(0, 1).width);
    assert.ok(reach(20, 2).width <= reach(0, 2).width);
  });
});
