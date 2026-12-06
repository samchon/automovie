import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { withHumanGaitPreset } from "./withHumanGaitPreset";

describe("withHumanGaitPreset", () => {
  test("lets the row's prescribed fields replace the caller's and keeps the others", () => {
    const context = {
      subject: "ann",
      params: { pace: "normal", stride: 1.1, to: { x: 1, y: 0, z: 0 } },
    } as unknown as IAutoMovieMotionHumanActionContext<{ pace: string; stride: number }>;
    const preset: { pace: "slow"; arms: number } = { pace: "slow", arms: 0.5 };
    const prepared = withHumanGaitPreset(context, preset);
    assert.deepEqual(prepared.params, {
      pace: "slow",
      stride: 1.1,
      to: { x: 1, y: 0, z: 0 },
      arms: 0.5,
    });
  });

  test("leaves the caller's context and parameters unchanged", () => {
    const params: { pace: string } = { pace: "normal" };
    const context = { subject: "ann", params } as unknown as IAutoMovieMotionHumanActionContext<{
      pace: string;
    }>;
    const prepared = withHumanGaitPreset(context, { pace: "fast" });
    assert.equal(params.pace, "normal");
    assert.equal(context.params, params);
    assert.equal((prepared as unknown as { subject: string }).subject, "ann");
  });
});
