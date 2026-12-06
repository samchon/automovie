import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { footEntryContact } from "./footEntryContact";

describe("footEntryContact", () => {
  test("anchors bilateral soles symmetrically at floor level with identity rotation and places the ball ahead of the sole", async () => {
    const context = motionActionContext(await humanFixtureBody("m-average"), {});
    const leftSole = footEntryContact(context, "left", undefined);
    const rightSole = footEntryContact(context, "right", undefined);
    const leftBall = footEntryContact(context, "left", "ball");

    assert.deepEqual(leftSole.effector, { type: "foot", side: "left" });
    assert.deepEqual(leftBall.effector, { type: "foot", side: "left", point: "ball" });
    assert.equal(leftSole.target.type, "world");
    assert.equal(rightSole.target.type, "world");
    assert.equal(leftBall.target.type, "world");
    if (
      leftSole.target.type !== "world" ||
      rightSole.target.type !== "world" ||
      leftBall.target.type !== "world"
    )
      return;

    assert.deepEqual(leftSole.target.transform.rotation, AutoMovieEngineQuaternion.identity());
    assert.ok(leftSole.target.transform.position.x > 0);
    assert.ok(
      Math.abs(leftSole.target.transform.position.x + rightSole.target.transform.position.x) <= 1e-6,
    );
    assert.ok(Math.abs(leftSole.target.transform.position.y) <= 0.03);
    assert.ok(leftBall.target.transform.position.z > leftSole.target.transform.position.z + 0.03);
  });
});
