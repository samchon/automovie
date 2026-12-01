import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanFoot } from "../../posture/internal/HumanFoot";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { jumpGroundPosture } from "./jumpGroundPosture";
import { jumpJoints } from "./jumpJoints";
import { jumpPushEnd } from "./jumpPushEnd";
import { jumpState } from "./jumpState";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { prepareJumpStateLegs } from "./jumpState";
import { prepareLowerHumanPosture } from "../../posture/internal/lowerHumanPosture";

/*
 * Resolve phase values before solving flight time and launch velocity.
 * Parameter props: The shared pure terminal push geometry.
 * Parameter rootT: The unlowered terminal push root, world metres.
 * Parameter rootL: The unlowered touchdown root, world metres.
 * Parameter landing: The original authored flat landing footprints.
 * Parameter landingHeading: The flat landing's world heading in degrees.
 * Parameter landingKnee: The authored pole in the landing frame.
 * Returns: The two achieved canonical boundary states.
 */
export function jumpEndpoints(
  props: Parameters<typeof jumpPushEnd>[0],
  rootT: IAutoMovieVector3,
  rootL: IAutoMovieVector3,
  landing: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  landingHeading: number,
  landingKnee: typeof props.knee,
): jumpEndpoints.IEnds {
  const read: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution();
  const projection: IAutoMovieMotionHumanPosture.Projection =
    props.body.projection;
  const lower: ReturnType<typeof prepareLowerHumanPosture> =
    prepareLowerHumanPosture(props.body);
  const legs: ReturnType<typeof prepareJumpStateLegs> = prepareJumpStateLegs(
    props.body,
  );
  const terminal: ReturnType<typeof jumpPushEnd> = jumpPushEnd(
    props,
    rootT,
    read,
  );
  const pushed: IAutoMovieMotionHumanPosture = lower(
    {
      root: rootT,
      yaw: props.heading,
      pitch: 0,
      roll: 0,
      joints: {
        ...jumpJoints(
          props.body,
          props.upright.joints,
          jumpJoints.TAKEOFF,
          jumpJoints.TAKEOFF,
        ),
        ...terminal.joints,
      },
      limbs: terminal.limbs,
    },
    read,
  );
  const start: jumpState.IState = jumpState(
    props.body,
    jumpGroundPosture(props.body, pushed, props.reaching, read),
    legs,
    read,
    projection,
  );
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const side of ["left", "right"] as const)
    limbs[`${side}Leg`] = {
      point: landing[side].ankle,
      rotation: landing[side].rotation,
      bend: landingKnee(rootL, side, HumanFoot.heading(landing[side].rotation)),
      planted: true,
      contact: humanFootOffset(props.body, side, "mtp"),
    };
  const landed: IAutoMovieMotionHumanPosture = lower(
    {
      root: rootL,
      yaw: landingHeading,
      pitch: 0,
      roll: 0,
      joints: jumpJoints(
        props.body,
        props.upright.joints,
        jumpJoints.LANDING,
        jumpJoints.LANDING,
      ),
      limbs,
    },
    read,
  );
  const end: jumpState.IState = jumpState(
    props.body,
    jumpGroundPosture(props.body, landed, "landing", read),
    legs,
    read,
    projection,
  );
  return { start, end };
}

/*
 * One preparation of the achieved endpoints shared by flight goals and COM.
 */
export namespace jumpEndpoints {
  /*
   * Achieved terminal push and touchdown states.
   */
  export interface IEnds {
    /*
     * Achieved push end after lowering and physical fitting.
     */
    start: jumpState.IState;
    /*
     * Achieved first planted landing pose.
     */
    end: jumpState.IState;
  }
}
