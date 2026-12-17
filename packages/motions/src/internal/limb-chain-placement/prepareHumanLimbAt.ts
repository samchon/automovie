import type { AutoMovieCoreMotionKinematics } from "@automovie/core";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { flip as humanArmMirrorFlip } from "../arm-trajectory/human-arm-mirror/flip";
import { mirrorHumanJoint } from "../bone-symmetry/mirrorHumanJoint";
import type { IHumanLimbPlaced } from "./IHumanLimbPlaced";
import type { IHumanLimbRead } from "./IHumanLimbRead";
import { prepareHumanLimbPlacer } from "./prepareHumanLimbPlacer";
import { prepareMergeHumanLimbView } from "./prepareMergeHumanLimbView";
import { prepareReadHumanLimbRequest } from "./prepareReadHumanLimbRequest";

/**
 * One limb of one pose placed toward any point of one goal at a prescribed
 * swivel and bend branch, with no search, score or continuation. The records
 * the chain reads, their mirror image for a left limb and the engine's limb
 * (`prepareHumanLimbPlacer`) are prepared once. Each call carries only its goal, moved to the point,
 * into the world and places the chain there. Keep the body, pose and goal
 * unchanged while the result is in use.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Returns: The stage of the pose before the limb is placed and its goal,
 * attached or not, whose point each call replaces. Its reader gives the limb
 * placed at a point (the goal's frame, as goal.point), a swivel, degrees, in
 * the fit's seed frame (a left limb's in its mirror image), and a branch, 0 or
 * 1; null for a chain that is not hinged or is degenerate.
 */
export function prepareHumanLimbAt(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  capture?: (
    source: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
  ) => void,
) => (
  point: IAutoMovieVector3,
  swivel: number,
  branch: number,
) => IHumanLimbPlaced | null {
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const request = prepareReadHumanLimbRequest(body, limb);
  const placerOf = prepareHumanLimbPlacer(body, limb);
  const place = preparePlaced(left);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    capture?: (
      source: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace,
    ) => void,
  ) => {
    const read: IHumanLimbRead = request(pose, goal);
    const source: AutoMovieCoreMotionKinematics.ISeededChainFitWorkspace = placerOf(
      read,
    );
    // A left arm or leg is solved in its mirror, so only the unreflected
    // workspace can read the contact on the returned pose directly.
    if (!left) capture?.(source);
    const placed = place(pose, read);
    return (
      point: IAutoMovieVector3,
      swivel: number,
      branch: number,
    ): IHumanLimbPlaced | null => {
      return placed(
        source.placer.place(
          {
            ...read.request,
            target: read.place(left ? humanArmMirrorFlip(point) : point),
          },
          swivel,
          branch,
        ),
      );
    };
  };
}

/**
 * A chain posed on the limb's read records merged back into the pose: the
 * chain is posed on the records it reads (`HumanLimbView`), a left limb's in
 * their mirror image, and the posed records are merged back.
 */
function preparePlaced(
  left: boolean,
): (
  pose: IAutoMoviePose,
  read: IHumanLimbRead,
) => (posed: IHumanLimbPlaced | null) => IHumanLimbPlaced | null {
  const back: (joint: IAutoMovieJointPose) => IAutoMovieJointPose = left
    ? mirrorHumanJoint
    : (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
  const merge: ReturnType<typeof prepareMergeHumanLimbView> =
    prepareMergeHumanLimbView(null, back);
  return (pose: IAutoMoviePose, read: IHumanLimbRead) =>
    (posed: IHumanLimbPlaced | null): IHumanLimbPlaced | null =>
      posed === null
        ? null
        : {
            ...posed,
            pose: merge(pose, read.view, read.image.joints, posed.pose.joints),
          };
}
