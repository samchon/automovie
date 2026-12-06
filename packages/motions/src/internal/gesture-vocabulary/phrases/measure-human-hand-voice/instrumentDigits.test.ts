import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { TIPS } from "./TIPS";
import { instrumentDigits } from "./instrumentDigits";

describe("instrumentDigits", () => {
  test("lists every fingertip, in order, on a body whose digits are all reachable", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const side of ["left", "right"] as const)
      assert.deepEqual(instrumentDigits(motionActionContext(body, {}), side), [...TIPS]);
  });

  test("leaves out a fingertip whose digit bones the body cannot reach", async () => {
    const full: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const body: IAutoMovieMotionHumanBody = {
      ...full,
      topology: {
        ...full.topology,
        reachableBones: full.topology.reachableBones.filter((bone) => bone !== "leftThumbDistal"),
      },
    };
    assert.deepEqual(instrumentDigits(motionActionContext(body, {}), "left"), TIPS.filter((tip) => tip !== "thumbTip"));
    assert.deepEqual(instrumentDigits(motionActionContext(body, {}), "right"), [...TIPS]);
  });
});
