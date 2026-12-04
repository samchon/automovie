import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_POSTURE_KNEE } from "../../posture/internal/HUMAN_POSTURE_KNEE";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { prepareHipJoints } from "../../posture/internal/prepareHipJoints";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootPivot } from "../../posture/internal/prepareHumanFootPivot";
import { prepareHumanFrameFixedPoint } from "../../posture/internal/prepareHumanFrameFixedPoint";
import { prepareHumanPostureShort } from "../../posture/internal/prepareHumanPostureShort";
import { WALK_LEG_ROCKER } from "../../compose/locomotion/WALK_LEG_ROCKER";
import { prepareWalkLegHeelRise } from "../../compose/locomotion/prepareWalkLegHeelRise";
import { JUMP_PUSH_HEEL } from "./JUMP_PUSH_HEEL";
import { prepareJumpPushStanding } from "./prepareJumpPushStanding";
import type { IJumpPushProps } from "./IJumpPushProps";

/*
 * The raw end of the planted push, shared with the airborne initial state. All
 * carried entry rates vanish here; the heel rule still reads the actual
 * terminal hip, so its pitch is not replaced by the provisional request.
 * Parameter props: The push's body, geometry and knee rule, without its timed root
 * path.
 * Returns: The reader of the terminal pelvis/toes and leg goals, at the
 * unlowered terminal root, world metres; the caller still owns lowering and
 * physical resolution.
 */
export function prepareJumpPushEnd(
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
): (
  root: IAutoMovieVector3,
) => Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> {
  const left: boolean = props.takeoff === "left";
  const turn: IAutoMovieQuaternion = humanPostureHeading({
    yaw: props.heading,
    pitch: 0,
    roll: 0,
  });
  const hips: readonly [number, number, number] = props.upright.joints.hips ?? [
    0, 0, 0,
  ];
  const standing: ReturnType<typeof prepareJumpPushStanding> =
    prepareJumpPushStanding(
      prepareHumanPostureShort(props.body)(HUMAN_POSTURE_KNEE),
    );
  const pivot: ReturnType<ReturnType<typeof prepareHumanFootPivot>> =
    prepareHumanFootPivot(
      props.body,
      props.takeoff,
      "mtp",
    )(props.ball, props.supportHeading);
  const heelRise: ReturnType<ReturnType<typeof prepareWalkLegHeelRise>> =
    prepareWalkLegHeelRise(props.body, props.takeoff)(
      props.ball,
      props.supportHeading,
      WALK_LEG_ROCKER,
    );
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(
    props.body,
  );
  // The push writer's own rule at its end, read at the hip the planted leg
  // stands from (`prepareJumpPushStanding`), so the end meets the push it ends.
  const asked: number = Math.min(
    props.supportPitch,
    0,
    -JUMP_PUSH_HEEL,
  );
  const ankle: IAutoMovieVector3 = pivot(asked).ankle;
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    props.body,
    props.takeoff,
    "mtp",
  )();
  const plantedKnee: ReturnType<typeof props.knee> = props.knee(
    props.takeoff,
    props.supportHeading,
  );
  const reachingPoint: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareHumanFrameFixedPoint(props.heading, props.tuck);
  const reachingRotation: IAutoMovieQuaternion = HumanFootRotation(
    props.heading,
    0,
  );
  const reachingKnee: ReturnType<typeof props.knee> = props.knee(
    props.reaching,
    props.heading,
  );
  return (
    root: IAutoMovieVector3,
  ): Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> => {
    const joints: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
      root,
      turn,
      props.upright.joints.hips,
    );
    const stood: IAutoMovieVector3 | undefined = standing(
      left ? joints.left : joints.right,
      ankle,
    );
    const pitch: number = stood === undefined ? asked : heelRise(stood, asked);
    const foot: IAutoMovieMotionHumanFoot.IPlacement = pivot(pitch);
    const planted: IAutoMovieHumanLimbGoal = {
      point: foot.ankle,
      rotation: foot.rotation,
      bend: plantedKnee(root),
      planted: true,
      contact: { ...contact },
    };
    const reaching: IAutoMovieHumanLimbGoal = {
      point: reachingPoint(root),
      rotation: reachingRotation,
      bend: reachingKnee(root),
    };
    return left
      ? {
          joints: { hips, leftToes: [-pitch, 0, 0] },
          limbs: { leftLeg: planted, rightLeg: reaching },
        }
      : {
          joints: { hips, rightToes: [-pitch, 0, 0] },
          limbs: { rightLeg: planted, leftLeg: reaching },
        };
  };
}
