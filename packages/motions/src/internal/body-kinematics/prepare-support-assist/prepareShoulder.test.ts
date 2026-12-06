import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../../foot-support/prepareStandStance";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import { prepareShoulder } from "./prepareShoulder";

describe("prepareShoulder", async () => {
  const body = await humanFixtureBody("m-average");
  const quiet = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});
  const every = preparePoseBones(body)(
    prepareResolveHumanPosture(body)(quiet).pose,
  );

  test("reads each side's posed upper-arm joint", () => {
    assert.deepEqual(
      prepareShoulder(body, true)(quiet),
      every[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition,
    );
    assert.deepEqual(
      prepareShoulder(body, false)(quiet),
      every[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition,
    );
  });

  test("places the two shoulders a shoulder width apart", () => {
    const left = prepareShoulder(body, true)(quiet);
    const right = prepareShoulder(body, false)(quiet);
    assert.ok(
      Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z) > 0.2,
    );
  });
});
