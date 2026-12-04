import type {
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import {
  motionHumanArmRetimed,
} from "./motionHumanArmRetimed";
import { nclose } from "../../../../../test/src/features/internal/nclose";

export function test_motions_compose_arm_retimed(): void {
  const earlier: IAutoMovieMotionHumanArmPlanned.IWarm = {
    group: "left",
    span: { start: 0, ready: 1, relax: 2, end: 3 },
    state: state([0, 0.5, 1, 1.5, 2, 2.5, 3]),
  };

  // 1. Phrase by phrase.
  const carried: IAutoMovieMotionHumanArmTrajectory.IState | undefined =
    motionHumanArmRetimed(earlier, {
      start: 1,
      ready: 3,
      relax: 4,
      end: 7,
    });
  assert.ok(
    carried !== undefined &&
    [1, 2, 3, 3.5, 4, 5.5, 7].every((t: number, k: number): boolean => nclose(carried.times[k]!, t, ROUNDING)) &&
    carried.x === earlier.state.x &&
    carried.penalty === 0.5,
    "each knot at its phrase's share",
  );

  // 2. A hold of no length.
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
}

/** Rounding of an affine map, seconds. */
const ROUNDING: number = 1e-12;

/** The solution's state at the given knot times. */
function state(times: number[]): IAutoMovieMotionHumanArmTrajectory.IState {
  return { times, x: [[[1, 2]]], penalty: 0.5 };
}
