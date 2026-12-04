import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";
import { GET_UP_POSES } from "../../internal/floor-support/recovery/GET_UP_POSES";
import { supportAssistStep } from "../../compose/locomotion/supportAssistStep";

/*
 * Help someone up from the floor: both perform `support`. The helper, from
 * the squat, grips the helped person's wrist where it lies; the helped person
 * rises through sitting and squatting to standing with that hand gripping the
 * helper's palm, which bears on the helper while the hand holds and lets go
 * once the feet bear alone.
 *
 * The helped person rises through sitting and squatting to standing; no
 * timing of its own, the support planner's `support.SECONDS`, 1 s a stance
 * (provisional).
 */
export const humanCoupledHelpUp: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanCoupled.IHelpUp,
  IAutoMovieMotionHumanSupport.AssistRole
> = {
  name: "helpUp",
  roles: ["helper", "helped"],
  act: (
    role: IAutoMovieMotionHumanSupport.AssistRole,
    params: IAutoMovieMotionHumanCoupled.IHelpUp,
    cast: Readonly<Record<IAutoMovieMotionHumanSupport.AssistRole, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => {
    const side: AutoMovieHumanSide = params?.hand ?? "right";
    const part: IAutoMovieMotionHumanSupport.Part = `${side}Hand`;
    const feet: readonly IAutoMovieMotionHumanSupport.IContact[] = [
      { part: "leftFoot", kind: "bear" },
      { part: "rightFoot", kind: "bear" },
    ] as const;
    const partner: string = role === "helper" ? cast.helped : cast.helper;
    const grip: IAutoMovieMotionHumanSupport.IContact = {
      part,
      kind: "grip",
      target: {
        kind: "person",
        subject: partner,
        region: side === "left" ? "palmLeft" : "palmRight",
      },
    };
    const seconds: number = supportAssistStep();
    const paramsOf: IAutoMovieMotionHumanSupport.IParams = {
      assist: { role, partner, hand: side },
      stances: [
        {
          contacts:
            role === "helped"
              ? [{ part: "back", kind: "bear" }, grip]
              : [...feet, grip],
          ...(role === "helped" ? {} : { prefer: GET_UP_POSES.squat }),
          duration: seconds,
          event: "take",
        },
        {
          contacts:
            role === "helped"
              ? [{ part: "seat", kind: "bear" }, ...feet, grip]
              : [...feet, grip],
          prefer: role === "helped" ? GET_UP_POSES.sit : GET_UP_POSES.squat,
          duration: seconds,
          event: "seat",
        },
        {
          contacts: [...feet, grip],
          prefer: GET_UP_POSES.squat,
          duration: seconds,
          event: "lift",
        },
        {
          contacts: feet,
          prefer: GET_UP_POSES.stood,
          duration: seconds,
          event: "standing",
        },
      ],
    };
    return {
      name: "support",
      params: paramsOf,
    };
  },
};
