import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { prepareUnloadedFoot } from "./prepareUnloadedFoot";

describe("prepareUnloadedFoot", async () => {
  const body = await humanFixtureBody("m-average");
  const unload = prepareUnloadedFoot(body);
  const hip = { x: 0.1, y: 0.9, z: 0 };

  test("keeps a goal without a rotation, or at no weight", () => {
    const loose = { point: { x: 0.1, y: 0.08, z: 0.3 }, bend: { x: 0.1, y: 0.5, z: 0.4 } };
    assert.equal(unload(hip, loose), loose);
    const turned = { point: { x: 0.1, y: 0.08, z: 0.3 }, bend: { x: 0.1, y: 0.5, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    assert.equal(unload(hip, turned, 0), turned);
  });
});
