import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { prepareHumanTrunkPosePelvisPitch } from "../trunk-posture/prepareHumanTrunkPosePelvisPitch";
import { prepareHumanTrunkPosePivot } from "../trunk-pose/prepareHumanTrunkPosePivot";
import type { IWalkStepsPlanResult } from "../../internal/walk-step-schedule/IWalkStepsPlanResult";
import type { IWalkTempoPlan } from "../../internal/walk-tempo/IWalkTempoPlan";
import type { WalkStationHorizontalPoint } from "../walk-tempo/WalkStationHorizontalPoint";
import { walkReachTurn } from "./walkReachTurn";

/*
 * Prepare the displayed root's horizontal path for speed matching.
 * Parameter body: The fixed walking body.
 * Parameter gait: The gait's trunk inclination.
 * Parameter steps: The walking plan's fixed foot and root schedule.
 * Parameter tilt: The gait inclination with the tilt carried from entry.
 * Returns: The world X and Z coordinates at an action second.
 */
export function prepareWalkHorizontalRoot(
  body: IAutoMovieMotionHumanBody,
  gait: IAutoMovieMotionHumanWalkGait,
  steps: IWalkStepsPlanResult,
  tilt: (t: number, forward: number) => IAutoMovieMotionHumanLean.IAngles,
): NonNullable<IWalkTempoPlan["horizontalRoot"]> {
  const { lean }: IAutoMovieMotionHumanWalkGait = gait;
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
    prepareHumanTrunkPosePivot(body);
  const pelvisPitch: ReturnType<typeof prepareHumanTrunkPosePelvisPitch> =
    prepareHumanTrunkPosePelvisPitch();
  return (t: number, film?: number): WalkStationHorizontalPoint => {
    const inside: number = Math.min(steps.end, Math.max(0, t));
    const yaw: number = walkReachTurn(steps.yaw(inside), {
      left: steps.foot("left", inside),
      right: steps.foot("right", inside),
    }).yaw;
    return pivot(
      {
        root: steps.root(inside, film),
        yaw,
        pitch: 0,
        roll: 0,
        joints: {},
        limbs: {},
      },
      tilt(inside, pelvisPitch(lean * steps.amount(inside))),
    ).root;
  };
}
