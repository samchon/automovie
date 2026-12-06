import { holdingSide } from "./holdingSide";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("reads the hand that holds the prop at entry", async () => {
  const body = await humanFixtureBody("m-average");
  const left = motionActionContext(body, {}, { holds: { left: "cane" } });
  const right = motionActionContext(body, {}, { holds: { left: "cup", right: "cane" } });
  assert.equal(holdingSide(left, { type: "held", prop: "cane" }), "left");
  assert.equal(holdingSide(right, { type: "held", prop: "cane" }), "right");
});

test("refuses a prop neither hand holds", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {}, { holds: { left: "cup" } });
  assert.throws(
    () => holdingSide(context, { type: "held", prop: "cane" }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "participant" &&
      error.axis === "effector.prop",
  );
});
