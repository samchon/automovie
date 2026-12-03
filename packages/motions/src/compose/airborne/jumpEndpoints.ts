import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareJumpGroundPosture } from "./jumpGroundPosture";
import { prepareJumpJoints } from "./jumpJoints";
import { prepareJumpPushEnd } from "./jumpPushEnd";
import { prepareJumpState } from "./jumpState";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareLowerHumanPosture } from "../../posture/internal/prepareLowerHumanPosture";
import { JUMP_JOINTS_TAKEOFF } from "./jumpJoints";
import type { IJumpStateState } from "./jumpState";
import { JUMP_JOINTS_LANDING } from "./jumpJoints";
import { humanFootHeading } from "../../posture/internal/humanFootHeading";
import type { IJumpPushProps } from "./jumpPush";

/*
 * Resolve phase values before solving flight time and launch velocity.
 * Parameter props: The shared pure terminal push geometry.
 * Parameter rootT: The unlowered terminal push root, world metres.
 * Parameter landing: The original authored flat landing footprints.
 * Parameter landingHeading: The flat landing's world heading in degrees.
 * Parameter landingKnee: The authored pole in the landing frame.
 * Returns: The reader of the two achieved canonical boundary states, at the
 * unlowered touchdown root, world metres.
 */
export function prepareJumpEndpoints(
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
  landing: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  landingHeading: number,
  landingKnee: typeof props.knee,
): (rootL: IAutoMovieVector3) => IJumpEndpointsEnds {
  const lower: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = prepareLowerHumanPosture(props.body)();
  const joints: ReturnType<typeof prepareJumpJoints> = prepareJumpJoints(
    props.body,
    props.upright.joints,
  );
  const state: ReturnType<typeof prepareJumpState> = prepareJumpState(
    props.body,
  );
  const terminal: Pick<IAutoMovieMotionHumanPosture, "joints" | "limbs"> =
    prepareJumpPushEnd(props)(rootT);
  const pushed: IAutoMovieMotionHumanPosture = lower({
    root: rootT,
    yaw: props.heading,
    pitch: 0,
    roll: 0,
    joints: {
      ...joints(JUMP_JOINTS_TAKEOFF, JUMP_JOINTS_TAKEOFF),
      ...terminal.joints,
    },
    limbs: terminal.limbs,
  });
  const start: IJumpStateState = state(
    prepareJumpGroundPosture(props.body, props.reaching)(pushed),
  );
  const leftKnee: ReturnType<typeof landingKnee> = landingKnee(
    "left",
    humanFootHeading(landing.left.rotation),
  );
  const rightKnee: ReturnType<typeof landingKnee> = landingKnee(
    "right",
    humanFootHeading(landing.right.rotation),
  );
  const leftContact: IAutoMovieVector3 = prepareHumanFootOffset(
    props.body,
    "left",
    "mtp",
  )();
  const rightContact: IAutoMovieVector3 = prepareHumanFootOffset(
    props.body,
    "right",
    "mtp",
  )();
  const ground: ReturnType<typeof prepareJumpGroundPosture> =
    prepareJumpGroundPosture(props.body, "landing");
  return (rootL: IAutoMovieVector3): IJumpEndpointsEnds => ({
    start,
    end: state(
      ground(
        lower({
          root: rootL,
          yaw: landingHeading,
          pitch: 0,
          roll: 0,
          joints: joints(JUMP_JOINTS_LANDING, JUMP_JOINTS_LANDING),
          limbs: {
            leftLeg: {
              point: landing.left.ankle,
              rotation: landing.left.rotation,
              bend: leftKnee(rootL),
              planted: true,
              contact: { ...leftContact },
            },
            rightLeg: {
              point: landing.right.ankle,
              rotation: landing.right.rotation,
              bend: rightKnee(rootL),
              planted: true,
              contact: { ...rightContact },
            },
          },
        }),
      ),
    ),
  });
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
