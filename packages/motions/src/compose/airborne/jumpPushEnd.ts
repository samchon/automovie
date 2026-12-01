import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { jumpPushStanding } from "./jumpPush";
import { walkLegHeelRise } from "../locomotion/walkLeg";
import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import type { IJumpPushProps } from "./jumpPush";
import { JUMP_PUSH_HEEL } from "./jumpPush";
import { WALK_LEG_ROCKER } from "../locomotion/walkLeg";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFootPivot } from "../../posture/internal/humanFootPivot";

/*
 * The raw end of the planted push, shared with the airborne initial state. All
 * carried entry rates vanish here; the heel rule still reads the actual
 * terminal hip, so its pitch is not replaced by the provisional request.
 * Parameter props: The push's body, geometry and knee rule, without its timed root
 * path.
 * Parameter root: The unlowered terminal root, world metres.
 * Parameter resolution: Optional exact FK source borrowed only for this synchronous
 * terminal hip read.
 * Returns: The terminal pelvis/toes and leg goals; the caller still owns
 * lowering and physical resolution.
 */
export function jumpPushEnd(
  props: Pick<IJumpPushProps, | "body"
  | "takeoff"
  | "reaching"
  | "supportPitch"
  | "supportHeading"
  | "ball"
  | "upright"
  | "heading"
  | "tuck"
  | "knee">,
  root: IAutoMovieVector3,
  resolution?: IAutoMoviePoseResolution.ISource,
): Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> {
  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(resolution);
  const hip: IAutoMovieVector3 = hipJoints(
    props.body,
    root,
    humanPostureHeading({ yaw: props.heading, pitch: 0, roll: 0 }),
    props.upright.joints.hips,
    read(),
  )[props.takeoff];
  // The push writer's own rule at its end, read at the hip the planted leg
  // stands from (`jumpPush.standing`), so the end meets the push it ends.
  const asked: number = Math.min(props.supportPitch, 0, -JUMP_PUSH_HEEL);
  const stood: IAutoMovieVector3 | undefined = jumpPushStanding(
    hip,
    humanFootPivot(
      props.body,
      props.takeoff,
      { type: "socket", socket: "mtp" },
      props.ball,
      props.supportHeading,
      asked,
    ).ankle,
    prepareHumanPostureShort(props.body, HUMAN_POSTURE_KNEE),
  );
  const pitch: number =
    stood === undefined
      ? asked
      : walkLegHeelRise(
          props.body,
          props.takeoff,
          stood,
          props.ball,
          props.supportHeading,
          asked,
          WALK_LEG_ROCKER,
        );
  const foot: IAutoMovieMotionHumanFoot.IPlacement = humanFootPivot(
    props.body,
    props.takeoff,
    { type: "socket", socket: "mtp" },
    props.ball,
    props.supportHeading,
    pitch,
  );
  return {
    joints: {
      hips: props.upright.joints.hips ?? [0, 0, 0],
      [`${props.takeoff}Toes`]: [-pitch, 0, 0],
    },
    limbs: {
      [`${props.takeoff}Leg`]: {
        point: foot.ankle,
        rotation: foot.rotation,
        bend: props.knee(root, props.takeoff, props.supportHeading),
        planted: true,
        contact: humanFootOffset(props.body, props.takeoff, "mtp"),
      },
      [`${props.reaching}Leg`]: {
        point: humanFramePoint(
          { origin: root, yaw: props.heading },
          props.tuck,
        ),
        rotation: HumanFootRotation(props.heading, 0),
        bend: props.knee(root, props.reaching, props.heading),
      },
    },
  };
}
