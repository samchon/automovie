import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";

/**
 * Seconds of each of the four stances: a quarter of a trained young adult's
 * 2.6 s from supine to standing (Ulbrich et al. 2000).
 */
const STANCE_SECONDS: number = 0.65;

/** Both feet on the floor. */
const FEET: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
];

/** Cast a helper in a squat and a helped person who rises by the helper's hand. */
export function humanCoupledHelpUp(): IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanCoupled.IHelpUp,
  IAutoMovieMotionHumanSupport.AssistRole
> {
  return {
    name: "helpUp",
    roles: ["helper", "helped"],
    act: (
      role: IAutoMovieMotionHumanSupport.AssistRole,
      params: IAutoMovieMotionHumanCoupled.IHelpUp,
      cast: Readonly<Record<IAutoMovieMotionHumanSupport.AssistRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => {
      const hand: AutoMovieHumanSide = params?.hand ?? "right";
      const helped: boolean = role === "helped";
      const partner: string = helped ? cast.helper : cast.helped;
      const grip: IAutoMovieMotionHumanSupport.IContact = {
        part: `${hand}Hand`,
        kind: "grip",
        target: {
          kind: "person",
          subject: partner,
          region: hand === "left" ? "palmLeft" : "palmRight",
        },
      };
      return {
        name: "support",
        params: {
          assist: { role, partner, hand },
          stances: [
            {
              contacts: helped
                ? [{ part: "back", kind: "bear" }, grip]
                : [...FEET, grip],
              ...(helped ? {} : { prefer: GET_UP_POSES.squat }),
              duration: STANCE_SECONDS,
              event: "take",
            },
            {
              contacts: helped
                ? [{ part: "seat", kind: "bear" }, ...FEET, grip]
                : [...FEET, grip],
              prefer: helped ? GET_UP_POSES.sit : GET_UP_POSES.squat,
              duration: STANCE_SECONDS,
              event: "seat",
            },
            {
              contacts: [...FEET, grip],
              prefer: GET_UP_POSES.squat,
              duration: STANCE_SECONDS,
              event: "lift",
            },
            {
              contacts: FEET,
              prefer: GET_UP_POSES.stood,
              duration: STANCE_SECONDS,
              event: "standing",
            },
          ],
          ends: { kind: "standing" },
        } satisfies IAutoMovieMotionHumanBase.ISupportStances,
      };
    },
  };
}
