import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanChain } from "./prepareHumanChain";

describe("prepareHumanChain", async () => {
  const body = await humanFixtureBody("m-average");

  test("identifies parent, deduplicated requested bones, and affected limbs for trunk and limb subchains", () => {
    const trunk = prepareHumanChain(body, ["spine", "chest", "neck"]);
    assert.equal(trunk.parent, "hips");
    assert.deepEqual(trunk.limbs, []);
    assert.deepEqual(trunk.requested, ["spine", "chest", "neck", "hips"]);
    assert.equal(trunk.links.length, 3);
    assert.equal(trunk.links[0]!.link, "spine");
    assert.equal(trunk.links[0]!.limit.type, "clinical");

    const rooted = prepareHumanChain(body, ["hips", "spine"]);
    assert.equal(rooted.parent, null);
    assert.deepEqual(rooted.limbs, []);
    assert.deepEqual(rooted.requested, ["hips", "spine"]);

    const rightLeg = prepareHumanChain(body, ["rightUpperLeg", "rightLowerLeg"]);
    assert.equal(rightLeg.parent, "hips");
    assert.deepEqual(rightLeg.limbs, ["rightLeg"]);
    assert.deepEqual(
      rightLeg.links[0]!.rest.position,
      body.bones[AutoMovieEngineBoneIndex.rightUpperLeg]!.rest.translation,
    );
  });
});
