import type { IHumanMersenneTwisterDrawn } from "../IHumanMersenneTwisterDrawn";
import type { IHumanMersenneTwisterState } from "../IHumanMersenneTwisterState";
import { prepareHumanMersenneTwisterUniformReal } from "../prepareHumanMersenneTwisterUniformReal";

import type { IQuery as IHumanArmConnectQuery } from "./IQuery";
import { JIGGLE } from "./JIGGLE";
import { ATTEMPTS } from "./ATTEMPTS";

/**
 * MoveIt's start repair (`FixStartStateCollision::adaptAndPlan`,
 * moveit/moveit
 * moveit_ros/planning/planning_request_adapter_plugins/src/fix_start_state_collision.cpp
 * lines 125-149 at commit f6a684f979ded4ac93c6c66a699d74b2c7d52864,
 * BSD-3-Clause, Copyright (c) 2012, Willow Garage, Inc.): each attempt walks
 * the joint coordinates in order, draws one uniformly within `JIGGLE` of its
 * range about its original value, clipped to the range
 * (`getVariableRandomPositionsNearBy`), keeps it in the state, and stops at
 * the first valid state; the time is kept.
 */
export function repair<State>(
  query: IHumanArmConnectQuery<State>,
  rng: IHumanMersenneTwisterState,
): number[] | null {
  const dims: number = query.low.length;
  const state: number[] = [...query.start];
  let drawing: IHumanMersenneTwisterState = rng;
  // Each coordinate's draw, within `JIGGLE` of its range about its start.
  const nearby: ((
    state: IHumanMersenneTwisterState,
  ) => IHumanMersenneTwisterDrawn)[] = query.low.map(
    (
      low: number,
      i: number,
    ): ((state: IHumanMersenneTwisterState) => IHumanMersenneTwisterDrawn) => {
      const reach: number = JIGGLE * (query.high[i]! - low);
      return prepareHumanMersenneTwisterUniformReal(
        Math.max(low, query.start[i]! - reach),
        Math.min(query.high[i]!, query.start[i]! + reach),
      );
    },
  );
  for (let c: number = 0; c < ATTEMPTS; ++c)
    for (let i: number = 0; i < dims; ++i) {
      const drawn: IHumanMersenneTwisterDrawn = nearby[i]!(drawing);
      state[i] = drawn.value;
      drawing = drawn.state;
      if (query.valid(state)) return state;
    }
  return null;
}
