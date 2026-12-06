import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bendPrepareKnee } from "./bendPrepareKnee";

describe("bendPrepareKnee", () => {
  const rest: IAutoMovieVector3[] = [];
  rest[AutoMovieEngineBoneIndex.leftLowerLeg] = { x: 0.1, y: 0.5, z: 0 };
  rest[AutoMovieEngineBoneIndex.rightLowerLeg] = { x: -0.1, y: 0.5, z: 0 };
  const body = { rest } as unknown as IAutoMovieMotionHumanBody;
  const posture = { root: { x: 1, y: 0, z: 2 }, yaw: 0 };

  test("points one metre straight ahead of the knee's place without a splay", () => {
    assert.ok(vclose(bendPrepareKnee(body, "left", 0)(posture), { x: 1.1, y: 0.5, z: 3 }, 1e-12));
  });

  test("opens each knee away from the midline by the same splay", () => {
    const left = bendPrepareKnee(body, "left", 20)(posture);
    const right = bendPrepareKnee(body, "right", 20)(posture);
    const leftKnee = { x: 1.1, y: 0.5, z: 2 };
    const rightKnee = { x: 0.9, y: 0.5, z: 2 };
    assert.ok(Math.abs(AutoMovieEngineVector3.distance(left, leftKnee) - 1) < 1e-12);
    assert.ok(Math.abs(left.x - leftKnee.x + (right.x - rightKnee.x)) < 1e-12);
    assert.ok(left.x - leftKnee.x > 0);
    assert.ok(Math.abs(left.z - right.z) < 1e-12);
  });

  test("takes an explicit heading in place of the posture's yaw", () => {
    const turned = bendPrepareKnee(body, "left", 0)(posture, 20);
    const splayed = bendPrepareKnee(body, "left", 20)(posture);
    assert.ok(vclose(turned, splayed, 1e-12));
  });
});
