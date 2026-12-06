import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHumanCarriedCouplingSeatReach } from "./prepareHumanCarriedCouplingSeatReach";

describe("prepareHumanCarriedCouplingSeatReach", async () => {
  const body = await humanFixtureBody("m-average");
  const reach = prepareHumanCarriedCouplingSeatReach(body);
  const along: number = body.measure.forearm + body.measure.hand / 2;

  test("hangs the palm straight under the shoulder at no elbow flexion and swings it forward on the forearm's circle", () => {
    const straight = reach.left(0);
    const bent = reach.left(90);
    assert.ok(nclose(straight.y - bent.y, -along, 1e-12));
    assert.ok(nclose(bent.z - straight.z, along, 1e-12));
    assert.equal(straight.x, bent.x);
  });

  test("keeps each side under its own shoulder", () => {
    assert.ok(reach.left(45).x > 0 && reach.right(45).x < 0);
  });
});
