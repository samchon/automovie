import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { motionHumanBody } from "../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { entryFootPoint } from "./entryFootPoint";
import { footEntryContact } from "./footEntryContact";

const context = motionActionContext(motionHumanBody("m-average"), {});

test("bears the foot where it stands as the action begins, on its sole or its named point", () => {
  assert.deepEqual(footEntryContact(context, "left", undefined), {
    effector: { type: "foot", side: "left" },
    target: {
      type: "world",
      transform: { position: entryFootPoint(context, "left", "sole"), rotation: AutoMovieEngineQuaternion.identity() },
    },
  });
  const ball = footEntryContact(context, "right", "ball");
  assert.deepEqual(ball.effector, { type: "foot", side: "right", point: "ball" });
  assert.ok(ball.target.type === "world" && ball.target.transform.position.z === entryFootPoint(context, "right", "ball").z);
});
