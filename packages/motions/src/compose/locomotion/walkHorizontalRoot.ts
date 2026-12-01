import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkSteps,
} from "@automovie/interface";
import { walkReachTurn } from "./walkReach";
import { humanTrunkPosePivot } from "../internal/humanTrunkPosePivot";
import { humanTrunkPosePelvisPitch } from "../internal/humanTrunkPosePelvisPitch";
import type { WalkStationHorizontalRoot } from "./walkStation";
import type { WalkStationHorizontalPoint } from "./walkStation";

/*
 * Prepare the displayed root's horizontal path for speed matching.
 * Parameter body: The fixed walking body.
 * Parameter gait: The gait's trunk inclination.
 * Parameter steps: The walking plan's fixed foot and root schedule.
 * Returns: The world X and Z coordinates at an action second.
 */
export function walkHorizontalRoot(
  body: IAutoMovieMotionHumanBody,
  gait: IAutoMovieMotionHumanWalkGait,
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
): WalkStationHorizontalRoot {
  return (seconds: number): WalkStationHorizontalPoint => {
    const t: number = Math.min(steps.duration, Math.max(0, seconds));
    const yaw: number = walkReachTurn(steps.yaw(t), {
      left: steps.foot("left", t),
      right: steps.foot("right", t),
    }).yaw;
    return humanTrunkPosePivot(
      body,
      { root: steps.root(t), yaw, pitch: 0, roll: 0, joints: {}, limbs: {} },
      { pitch: humanTrunkPosePelvisPitch(gait.lean * steps.amount(t)), roll: 0 },
    ).root;
  };
}
