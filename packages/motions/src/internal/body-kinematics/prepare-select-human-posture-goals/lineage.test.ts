import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lineage } from "./lineage";

test("walks from the bone through each parent link to the rig's root", async () => {
  const body = await humanFixtureBody("m-average");
  const chain = lineage(body, "leftHand");
  assert.equal(chain[0], "leftHand");
  for (let i = 0; i + 1 < chain.length; ++i)
    assert.equal(body.bones[AutoMovieEngineBoneIndex[chain[i]!]]!.parent, chain[i + 1]);
  assert.equal(chain.at(-1), "hips");
  assert.ok(chain.includes("leftUpperArm") && !chain.includes("rightUpperArm"));
  assert.deepEqual(lineage(body, "hips"), ["hips"]);
});
