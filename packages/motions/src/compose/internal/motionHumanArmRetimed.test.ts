import type {
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { motionHumanArmRetimed } from "../../internal/arm-motion-phrases/motionHumanArmRetimed";

test("keeps knot shares when retiming and refuses a collapsed span", () => {
  const ROUNDING: number = 1e-12;

  function state(times: number[]): IAutoMovieMotionHumanArmTrajectory.IState {
    return { times, x: [[[1, 2]]], penalty: 0.5 };
  }

  const earlier: IAutoMovieMotionHumanArmPlanned.IWarm = {
    group: "left",
    span: { start: 0, ready: 1, relax: 2, end: 3 },
    state: state([0, 0.5, 1, 1.5, 2, 2.5, 3]),
  };

  const carried: IAutoMovieMotionHumanArmTrajectory.IState | undefined =
    motionHumanArmRetimed(earlier, {
      start: 1,
      ready: 3,
      relax: 4,
      end: 7,
    });
  assert.ok(
    carried !== undefined &&
    [1, 2, 3, 3.5, 4, 5.5, 7].every((t: number, k: number): boolean =>
      nclose(carried.times[k]!, t, ROUNDING),
    ) &&
    carried.x === earlier.state.x &&
    carried.penalty === 0.5,
    "each knot at its phrase's share",
  );

  assert.deepEqual(
    motionHumanArmRetimed(earlier, {
      start: 0,
      ready: 1,
      relax: 1,
      end: 3,
    }),
    undefined,
    "a collapsed hold is refused",
  );
});
