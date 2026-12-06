import type { IAutoMovieMotionHumanEffector, IAutoMovieMotionHumanPreparedContact } from "@automovie/interface";

import { windowPart } from "./windowPart";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("records each body part on its own contact segment", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {}, { holds: { right: "cane" } });
  const rows: readonly [IAutoMovieMotionHumanEffector, IAutoMovieMotionHumanPreparedContact["part"]][] = [
    [{ type: "hand", side: "left" }, "leftHand"],
    [{ type: "foot", side: "right" }, "rightFoot"],
    [{ type: "pelvis" }, "seat"],
    [{ type: "back" }, "back"],
    [{ type: "chest" }, "chest"],
    [{ type: "head" }, "head"],
    [{ type: "knee", side: "left" }, "leftLowerLeg"],
    [{ type: "shin", side: "right" }, "rightLowerLeg"],
    [{ type: "elbow", side: "left" }, "leftLowerArm"],
    [{ type: "forearm", side: "right" }, "rightLowerArm"],
    // A held prop's point bears through the hand that holds it.
    [{ type: "held", prop: "cane" }, "rightHand"],
  ];
  for (const [effector, part] of rows) assert.equal(windowPart(context, effector), part, effector.type);
});

test("refuses a worn prop's point, whose wearing segment the entry does not record", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  assert.throws(
    () => windowPart(context, { type: "worn", prop: "shield" }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "effector",
  );
});
