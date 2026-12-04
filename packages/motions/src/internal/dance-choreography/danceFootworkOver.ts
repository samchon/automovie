import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanDanceTrajectory,
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";

import type { IDanceFootworkFoot } from "./IDanceFootworkFoot";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { preparePelvisReachHeight } from "../../posture/internal/preparePelvisReachHeight";

/**
 * A trajectory's hips set over its feet: the feet's midpoint on the floor plan at
 * the entry's standing height above the entry's feet, lowered by a crouch,
 * and lowered further where feet a stride apart would leave a leg short of
 * its ankle (`pelvisReachHeight`).
 * Parameter body: The dancer's body.
 * Parameter entry: The entry state.
 * Parameter yaw: The trajectory's heading.
 * Parameter feet: Its prepared foot trajectories.
 * Parameter crouch: How far below standing the hips ride, metres.
 * Returns: The hips path.
 */
export function danceFootworkOver(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
  yaw: IAutoMovieMotionHumanDanceTrajectory["yaw"],
  { left, right }: Readonly<Record<AutoMovieHumanSide, IDanceFootworkFoot>>,
  crouch: number,
): (t: number) => IAutoMovieVector3 {
  const hips: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    entry.posture.root,
    AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(entry.posture),
      body.rest[AutoMovieEngineBoneIndex.hips]!,
    ),
  );
  const height: number =
    hips.y -
    (entry.feet.left.ankle.y + entry.feet.right.ankle.y) / 2 -
    crouch;
  const reach: ReturnType<typeof preparePelvisReachHeight> =
    preparePelvisReachHeight(body);
  return (t: number): IAutoMovieVector3 => {
    const a: IAutoMovieVector3 = left.placed(t).ankle;
    const b: IAutoMovieVector3 = right.placed(t).ankle;
    const floor: number = Math.min(a.y, b.y);
    const asked: IAutoMovieVector3 = {
      x: (a.x + b.x) / 2,
      y: floor + height,
      z: (a.z + b.z) / 2,
    };
    // Feet a stride apart lower the hips until both legs reach.
    return {
      ...asked,
      y: reach(asked, yaw(t), {
        left: a,
        right: b,
      }),
    };
  };
}
