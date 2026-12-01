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
export function prepareWalkHorizontalRoot(
  body: IAutoMovieMotionHumanBody,
  gait: IAutoMovieMotionHumanWalkGait,
  steps: IAutoMovieMotionHumanWalkSteps.IPlan,
): WalkStationHorizontalRoot {
  const { lean }: IAutoMovieMotionHumanWalkGait = gait;
  return (t: number): WalkStationHorizontalPoint => {
    const inside: number = Math.min(steps.duration, Math.max(0, t));
    const yaw: number = walkReachTurn(steps.yaw(inside), {
      left: steps.foot("left", inside),
      right: steps.foot("right", inside),
    }).yaw;
    return humanTrunkPosePivot(
      body,
      { root: steps.root(inside), yaw, pitch: 0, roll: 0, joints: {}, limbs: {} },
      { pitch: humanTrunkPosePelvisPitch(lean * steps.amount(inside)), roll: 0 },
    ).root;
  };
}
