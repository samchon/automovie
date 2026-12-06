import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanBody, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bendCrossed } from "./bendCrossed";

describe("bendCrossed", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const crossed = bendCrossed(motionActionContext(body, {}));
  const offset = (target: IAutoMovieMotionFrameTarget): IAutoMovieVector3 => {
    assert.ok(target.type === "offset");
    assert.deepEqual(target.of, { type: "link", link: "chest" });
    return target.transform.position;
  };

  test("states every palm and elbow on the chest", () => {
    for (const side of ["left", "right"] as const) {
      offset(crossed[side].palm);
      offset(crossed[side].elbow);
    }
  });

  test("lays each palm across the midline on the other arm, the elbows on their own sides", () => {
    // The chest link's +X is the body's left.
    assert.ok(offset(crossed.left.palm).x < 0 && offset(crossed.right.palm).x > 0);
    assert.ok(offset(crossed.left.elbow).x > 0 && offset(crossed.right.elbow).x < 0);
  });

  test("hangs the right forearm in front of the left", () => {
    assert.ok(offset(crossed.right.elbow).z >= offset(crossed.left.elbow).z);
  });

  test("prepares the same fold for the same body", () => {
    assert.deepEqual(bendCrossed(motionActionContext(body, {})), crossed);
  });
});
