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
import { prepareStandFeetOffset } from "./prepareStandFeetOffset";

describe("prepareStandFeetOffset", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<object> = motionActionContext(body, {});
  const offset = prepareStandFeetOffset(body)(prepareStandFeet(body)(context.entry, 0));

  test("leaves no displacement at the trajectory's end, where the ankles are the flat ones", () => {
    assert.ok(vclose(offset(1), { x: 0, y: 0, z: 0 }, 1e-9));
  });
});
