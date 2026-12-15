import { vclose } from "@automovie/config";
import { AutoMovieCoreBoneIndex, AutoMovieCoreRigidTransform } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedLimbTrack } from "../test/motions/preparedLimbTrack";
import { preparedMotion } from "../test/motions/preparedMotion";
import { prepareGripPlants } from "./prepareGripPlants";

test("a moving handle retains its displayed socket only from closure to release", async () => {
  const body = await humanFixtureBody("m-average");
  const { pose } = motionActionContext(body, {}).entry;
  const pivot = { x: 0.01, y: -0.04, z: 0.02 };
  const motion = preparedMotion.of([{
    ...preparedLimbTrack("rightArm", 0, 1), pivot, input: "handles",
  }]);
  const read = prepareGripPlants(body, {
    ...motion,
    inputs: [{ name: "handles", target: { type: "root", entity: "cart" } }],
    contacts: [{
      part: "rightHand", kind: "grip", start: 0.25, end: 0.75,
      support: { kind: "prop", subject: "cart", carries: false },
    }],
  }, 2);
  assert.ok(read);
  const wrist = preparePoseBones(body, ["rightHand"])(pose)[AutoMovieCoreBoneIndex.rightHand]!;
  const target = AutoMovieCoreRigidTransform.preparePoint({
    position: wrist.worldPosition, rotation: wrist.worldRotation,
  })(pivot);
  assert.equal(read("right", 2.75, pose), undefined);
  assert.equal(read("left", 2.5, pose), undefined);
  assert.equal(read("right", 2.249, pose), undefined);
  for (const time of [2.5, 2.25, 2.749, 2.5]) {
    const goal = read("right", time, pose);
    assert.ok(goal?.contact && goal.rotation && goal.planted);
    assert.ok(vclose(AutoMovieCoreRigidTransform.preparePoint({
      position: goal.point, rotation: goal.rotation,
    })(goal.contact), target, 1e-12));
  }
});
