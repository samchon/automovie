import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { jumpGroundPosture } from "./jumpGroundPosture";
import { jumpJoints } from "./jumpJoints";
import { jumpPushEnd } from "./jumpPushEnd";
import { jumpState } from "./jumpState";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { prepareJumpStateLegs } from "./jumpState";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { JUMP_JOINTS_TAKEOFF } from "./jumpJoints";
import type { IJumpStateState } from "./jumpState";
import { JUMP_JOINTS_LANDING } from "./jumpJoints";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import type { IJumpPushProps } from "./jumpPush";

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
  props: Pick<
    IJumpPushProps,
    | "body"
    | "takeoff"
    | "reaching"
    | "supportPitch"
    | "supportHeading"
    | "ball"
    | "upright"
    | "heading"
    | "tuck"
    | "knee"
  >,
  rootT: IAutoMovieVector3,
  rootL: IAutoMovieVector3,
  landing: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  landingHeading: number,
  landingKnee: typeof props.knee,
): IJumpEndpointsEnds {
  const projection: IAutoMovieMotionHumanPosture.Projection =
    props.body.projection;
  const lower: (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture =
    prepareLowerHumanPosture(props.body);
  const legs: IHumanPoseBones = prepareJumpStateLegs(
    props.body,
  );
  const terminal: Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> = jumpPushEnd(
    props,
    rootT,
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
          JUMP_JOINTS_TAKEOFF,
          JUMP_JOINTS_TAKEOFF,
        ),
        ...terminal.joints,
      },
      limbs: terminal.limbs,
    },
  );
  const start: IJumpStateState = jumpState(
    props.body,
    jumpGroundPosture(props.body, pushed, props.reaching),
    legs,
    projection,
  );
  const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
  for (const side of ["left", "right"] as const)
    limbs[`${side}Leg`] = {
      point: landing[side].ankle,
      rotation: landing[side].rotation,
      bend: landingKnee(rootL, side, humanFootHeading(landing[side].rotation)),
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
        JUMP_JOINTS_LANDING,
        JUMP_JOINTS_LANDING,
      ),
      limbs,
    },
  );
  const end: IJumpStateState = jumpState(
    props.body,
    jumpGroundPosture(props.body, landed, "landing"),
    legs,
    projection,
  );
  return { start, end };
}

/*
 * One preparation of the achieved endpoints shared by flight goals and COM.
 */

/*
 * Achieved terminal push and touchdown states.
 */
export interface IJumpEndpointsEnds {
  /*
   * Achieved push end after lowering and physical fitting.
   */
  start: IJumpStateState;
  /*
   * Achieved first planted landing pose.
   */
  end: IJumpStateState;
}
