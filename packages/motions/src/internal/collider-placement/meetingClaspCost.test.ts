import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IMeetingClaspPalm } from "./IMeetingClaspPalm";
import { meetingClaspCost } from "./meetingClaspCost";

describe("meetingClaspCost", () => {
  // The cost reads only the upper arm's length of the palm's body.
  function palm(upperArm: number): IMeetingClaspPalm {
    return { role: { body: { measure: { upperArm } } } } as unknown as IMeetingClaspPalm;
  }
  function reach(miss: number, departure: number): IAutoMovieMotionHumanGrasp.IReach {
    return { miss, departure } as IAutoMovieMotionHumanGrasp.IReach;
  }

  test("costs a reach by its miss alone when it departs from no rest", () => {
    assert.equal(meetingClaspCost(reach(0.02, 0), palm(0.3)), 0.02);
  });

  test("weighs each degree of departure as a millimetre-scaled arc of the upper arm", () => {
    // 180 degrees sweeps pi upper arms; a thousand times that is weighed.
    assert.ok(
      Math.abs(meetingClaspCost(reach(0, 180), palm(0.3)) - 1000 * Math.PI * 0.3) < 1e-9,
    );
    assert.ok(
      Math.abs(
        meetingClaspCost(reach(0.01, 10), palm(0.25)) -
          (0.01 + (1000 * 10 * Math.PI * 0.25) / 180),
      ) < 1e-12,
    );
  });
});
