import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IProps as ISitHandMeetProps } from "../seated-placement/sit-hand-meet/IProps";
import type { Posture as SitHandMeetPosture } from "../seated-placement/sit-hand-meet/Posture";
import type { ILowering } from "./prepare-sit-hand-meet/ILowering";
import { prepareFirstMeets } from "./prepare-sit-hand-meet/prepareFirstMeets";

/** Prepare the first instant of a sit's lowering at which a hanging hand meets its thigh. */
/**
 * Prepare the first instant of a sit's lowering at which a hanging hand meets
 * its rising thigh: the body lowered as the sit lowers it, the arm held as the
 * action was entered (the arm a hand hangs by until its reach), and the tangle
 * audit's own reading of the hand-and-digit segments against the thigh's
 * (`AutoMovieMotionHumanAuditTangleMargin.own`, both ways): the hand meets the
 * thigh where a probe of either first lies deeper in the other than its
 * reference depth by more than the admission allows (`HumanAuditModel
 * .ALLOWANCE`, the depth the planner's pairs and the audit admit), so a hand
 * that rests against its thigh as the body stands is not met by it. A seated
 * person's hands land on the thighs as the thighs come up under them, so a sit
 * opens a hand's rest there rather than hanging it inside the thigh. Read at
 * the plan's frame grid (`HUMAN_ARM_TRAJECTORY_STEP`), the resolution
 * every trajectory of the plan is read at, from the plan's start, and at the last
 * second asked.
 * Parameter props: The body, the entry, the side and the last second.
 * Returns: The reader of the sit's lowering, which gives the first such second
 * at which the hand meets the thigh; none where it does not by the last second.
 */
export function prepareSitHandMeet(
  props: ISitHandMeetProps,
): (posture: SitHandMeetPosture) => number | undefined;

/**
 * Prepare the read of the unbraced hands' first meetings during a sit's
 * lower-body trajectory. The world foot goals place the thighs below the hips.
 * Each entry arm is a separate branch below the chest, so both hands observe
 * the same thighs and each sees its own entry angles when resolved in one pose.
 * Neither an arm nor a digit goal belongs to this lowering.
 * Parameter props: The sit's body, entry, unbraced sides and last second.
 * Returns: The reader of the sit's lowering, which gives the first meeting
 * second for each hand that meets its thigh.
 */
export function prepareSitHandMeet(
  props: ILowering,
): (posture: SitHandMeetPosture) => Partial<Record<AutoMovieHumanSide, number>>;

export function prepareSitHandMeet(
  props: ISitHandMeetProps | ILowering,
):
  | ((posture: SitHandMeetPosture) => number | undefined)
  | ((
      posture: SitHandMeetPosture,
    ) => Partial<Record<AutoMovieHumanSide, number>>) {
  if (props.side !== undefined) {
    const side: AutoMovieHumanSide = props.side;
    const meets: ReturnType<typeof prepareFirstMeets> = prepareFirstMeets(
      props,
      [side],
    );
    return (posture: SitHandMeetPosture): number | undefined =>
      meets(
        (t: number): IAutoMovieMotionHumanPosture => {
          const placed: IAutoMovieMotionHumanPosture = posture(t);
          const { leftArm, rightArm, ...legs } = placed.limbs;
          // Both arm goals are read apart, the side's own dropped.
          const kept: IAutoMovieMotionHumanPosture["limbs"] =
            side === "left"
              ? rightArm === undefined
                ? legs
                : { ...legs, rightArm }
              : leftArm === undefined
                ? legs
                : { ...legs, leftArm };
          return { ...placed, limbs: kept };
        },
      )[side];
  }
  const meets: ReturnType<typeof prepareFirstMeets> = prepareFirstMeets(
    props,
    props.sides,
  );
  return (posture: SitHandMeetPosture) =>
    meets((t: number): IAutoMovieMotionHumanPosture => {
      const { root, yaw, pitch, roll, joints, rotation, limbs } = posture(t);
      return {
        root,
        yaw,
        pitch,
        roll,
        joints,
        ...(rotation === undefined ? {} : { rotation }),
        limbs: {
          ...(limbs.leftLeg === undefined ? {} : { leftLeg: limbs.leftLeg }),
          ...(limbs.rightLeg === undefined ? {} : { rightLeg: limbs.rightLeg }),
        },
      };
    });
}
