import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupportCarry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandFeet } from "./prepareStandFeet";

describe("prepareStandFeet", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The average man standing quiet at the origin, facing +Z.
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(body, {});
  const feet = prepareStandFeet(body)(context.entry, 0);

  test("settles both planted ankles level, at the entry feet's height", () => {
    assert.ok(Math.abs(feet.flat.left.y - feet.flat.right.y) < 1e-9);
    assert.ok(Math.abs(feet.flat.left.y - context.entry.feet.left.ankle.y) < 1e-3);
  });
});
