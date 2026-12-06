import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { lieDownFeetBones } from "./lieDownFeetBones";

describe("lieDownFeetBones", async () => {
  const body = await humanFixtureBody("m-average");

  test("lists the feet, the shanks and the bones of every foot socket", () => {
    const { sockets } = body.surfaces;
    assert.deepEqual(lieDownFeetBones({ body }), [
      "leftFoot",
      "rightFoot",
      "leftLowerLeg",
      "rightLowerLeg",
      sockets.heelLeft.bone,
      sockets.heelRight.bone,
      sockets.ballLeft.bone,
      sockets.ballRight.bone,
      sockets.toeLeft.bone,
      sockets.toeRight.bone,
    ]);
  });

  test("names only bones of each foot and shank", () => {
    for (const bone of lieDownFeetBones({ body }))
      assert.match(bone, /^(left|right)(Foot|LowerLeg|Toes)$/);
  });
});
