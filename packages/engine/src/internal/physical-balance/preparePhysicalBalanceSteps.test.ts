import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalBalanceSteps } from "./preparePhysicalBalanceSteps";

describe("preparePhysicalBalanceSteps", () => {
  const limb = (bone: string): IAutoMovieFootfallPattern.ILimb => ({
    bone,
    chain: [bone],
    phase: 0,
    duty: 0.5,
    offset: { forward: 0, left: 0 },
    stride: [{ speed: 0, length: 0 }],
  });
  const at: IAutoMovieStepPlanner.IPlacement = { point: [0, 0], yaw: 0, pitch: 0, clearance: 0 };
  const step = (bone: string): IAutoMovieStepPlanner.IStep => ({
    bone,
    kind: "swing",
    start: 0,
    end: 0.4,
    from: at,
    to: at,
  });
  const steps = preparePhysicalBalanceSteps([limb("left"), limb("right"), limb("left")]);

  test("pairs each recovery swing, the first first, with its limb's first place", () => {
    const left = step("left");
    const right = step("right");
    const state: IAutoMoviePhysicalRecoveryState = {
      last: "supported",
      offsets: {},
      steps: [],
      swing: right,
      swings: { left },
    };
    assert.deepEqual(steps(state), [
      { limb: 1, step: right },
      { limb: 0, step: left },
    ]);
  });

  test("places a swing of no limb at -1", () => {
    const tail = step("tail");
    assert.deepEqual(
      steps({ last: "supported", offsets: {}, steps: [], swing: tail }),
      [{ limb: -1, step: tail }],
    );
  });

  test("reads no steps without a swing", () => {
    assert.deepEqual(steps({ last: "supported", offsets: {}, steps: [] }), []);
  });
});
