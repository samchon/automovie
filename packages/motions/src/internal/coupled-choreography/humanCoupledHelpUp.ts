import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import { bySide } from "../layered-action/bySide";
import type { ISided } from "../layered-action/ISided";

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
      const helped: boolean = role === "helped";
      const partner: string = helped ? cast.helper : cast.helped;
      const sided:
        | IAutoMovieMotionHumanBase.ISupportStances
        | ISided<IAutoMovieMotionHumanBase.ISupportStances> = bySide(
        params?.hand ?? { type: "dominant", limb: "hand", of: cast.helper },
        stances,
      );
      return {
        name: "support",
        params: "by" in sided ? { sided } : sided,
      };

      /** The four stances, clasped by one hand of each. */
      function stances(
        hand: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanBase.ISupportStances {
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
        };
      }
    },
  };
}
