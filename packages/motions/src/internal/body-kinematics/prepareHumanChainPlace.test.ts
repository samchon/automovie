import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanChain } from "../limb-chain-placement/prepareHumanChain";
import { preparePoseBones } from "./preparePoseBones";
import { prepareHumanChainPlace } from "./prepareHumanChainPlace";

describe("prepareHumanChainPlace", async () => {
  const body = await humanFixtureBody("m-average");
  const bones: AutoMovieHumanoidBone[] = ["spine", "chest", "neck", "head"];
  const chain = prepareHumanChain(body, bones);
  const place = prepareHumanChainPlace(body, chain);
  const standing = prepareStandStance(body)({ x: 0.5, y: 0, z: -1 }, 30, {});
  const bent = { ...standing, joints: { ...standing.joints, chest: [20, 5, -10] as [number, number, number] } };

  test("reads each link's world frame from the placed pose", () => {
    const placed = place(bent);
    const read = preparePoseBones(body)(placed.pose);
    assert.equal(placed.frames.length, bones.length);
    bones.forEach((bone, i) => {
      const record = read[AutoMovieEngineBoneIndex[bone]]!;
      assert.deepEqual(placed.frames[i], { position: record.worldPosition, rotation: record.worldRotation });
    });
  });

  test("hangs the chain from its parent bone's world frame", () => {
    const placed = place(bent);
    const parent = preparePoseBones(body)(placed.pose)[AutoMovieEngineBoneIndex[chain.parent!]]!;
    assert.deepEqual(placed.parent, { position: parent.worldPosition, rotation: parent.worldRotation });
  });

  test("gives one local rotation per link, and a changed joint changes its own link's", () => {
    const upright = place(standing);
    const placed = place(bent);
    assert.equal(placed.base.length, bones.length);
    assert.notDeepEqual(placed.base[1], upright.base[1]);
    assert.deepEqual(placed.base[2], upright.base[2]);
  });
});
