import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareHumanFootAnkle } from "./prepareHumanFootAnkle";
import { prepareHumanFootPivot } from "./prepareHumanFootPivot";

describe("prepareHumanFootAnkle", async () => {
  const body = await humanFixtureBody("m-average");

  test("places the ankle by the closed-form pitch about the level foot, as the full pivot does without toes or roll", () => {
    const at = { x: 0.2, y: 0, z: -0.1 };
    const ankle = prepareHumanFootAnkle(body, "right", "ball")(at, -35);
    const pivot = prepareHumanFootPivot(body, "right", "ball")(at, -35);
    for (const pitch of [-40, 0, 25]) assert.ok(vclose(ankle(pitch), pivot(pitch).ankle, 1e-12), String(pitch));
  });
});
