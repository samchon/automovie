import type { IAutoMovieSwivelNear } from "@automovie/interface";

import { HINGED_SWIVEL_SWEEP_STEP } from "./HINGED_SWIVEL_SWEEP_STEP";

export function hingedSwivelReach(
  near: Pick<IAutoMovieSwivelNear, "steps">,
): number {
  return near.steps === undefined
    ? HINGED_SWIVEL_SWEEP_STEP
    : HINGED_SWIVEL_SWEEP_STEP * near.steps;
}
