import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { HUMAN_BONES_FEET } from "./HUMAN_BONES_FEET";
import { diveAnkleMid } from "./diveAnkleMid";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";

describe("diveAnkleMid", async () => {
  const body = await humanFixtureBody("m-average");
  const readAnkles = preparePoseBones(body, HUMAN_BONES_FEET);
  const mid = diveAnkleMid({ readAnkles, body });
  const stance = prepareStandStance(body);

  test("reads the mid-point of the two ankles of the seeded fit", () => {
    const posture = stance({ x: 0.4, y: 0, z: -1.2 }, 30, {});
    const bones = readAnkles(
      prepareResolveHumanPosture(body, HUMAN_BONES_FEET)(posture).pose,
    );
    const left = bones[AutoMovieEngineBoneIndex.leftFoot]!.worldPosition;
    const right = bones[AutoMovieEngineBoneIndex.rightFoot]!.worldPosition;
    assert.deepEqual(mid(posture), {
      x: (left.x + right.x) / 2,
      y: (left.y + right.y) / 2,
      z: (left.z + right.z) / 2,
    });
  });

  test("moves with the stance's root", () => {
    const here = mid(stance({ x: 0, y: 0, z: 0 }, 0, {}));
    const there = mid(stance({ x: 2, y: 0, z: 0 }, 0, {}));
    assert.ok(Math.abs(there.x - here.x - 2) < 1e-9);
    assert.ok(Math.abs(there.y - here.y) < 1e-9);
    assert.ok(Math.abs(there.z - here.z) < 1e-9);
  });
});
