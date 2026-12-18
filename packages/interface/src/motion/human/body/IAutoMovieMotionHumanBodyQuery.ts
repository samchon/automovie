import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieHumanBodyAnthropometry } from "../../../human/anthropometry/IAutoMovieHumanBodyAnthropometry";
import type { AutoMovieHumanSex } from "../../../human/parameters/AutoMovieHumanSex";
import type { IAutoMoviePhysicalProfile } from "../../../physics/IAutoMoviePhysicalProfile";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanHand } from "../hand/IAutoMovieMotionHumanHand";
import type { IAutoMovieMotionHumanLimits } from "../law/IAutoMovieMotionHumanLimits";

/** Fixed operands of a body query. Bind the rig, body or performance separately. */
export type IAutoMovieMotionHumanBodyQuery<
  K extends keyof IAutoMovieMotionHumanBodyQuery.IInputs = keyof IAutoMovieMotionHumanBodyQuery.IInputs,
> = {
  [P in K]: { readonly type: P; readonly args: IAutoMovieMotionHumanBodyQuery.IInputs[P] };
}[K];

export namespace IAutoMovieMotionHumanBodyQuery {
  /** A hand surface in the canonical rig. The default shape is relaxed. */
  type Hand = [
    side: AutoMovieHumanSide,
    surface: IAutoMovieMotionHumanHand.Surface,
    shape?: IAutoMovieMotionHumanHand.Shape,
  ];

  /** Immutable for the life of the compiled plan. */
  export interface IInputs {
    /** Prepare a rig with the given profile and optional generator measurements. */
    create: [profile: IAutoMoviePhysicalProfile, anthropometry?: IAutoMovieHumanBodyAnthropometry, sex?: AutoMovieHumanSex];
    /** Joint limits in clinical degrees. Omitted joints keep the rig's limits. */
    narrow: [joints: Readonly<Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>>];
    /** Straight reach in metres, to the wrist by default. */
    arm: [to?: "wrist" | "palm" | "tip"];
    /** Straight reach in metres, to the ankle by default. */
    leg: [to?: "ankle" | "sole"];
    /** Rest joint at a root posture in world metres. Defaults to the hips. */
    joint: [bone?: AutoMovieHumanoidBone];
    /** World floor height in metres beneath the lower ankle. */
    floor: [];
    /** World hand frame at a performance second. */
    displayed: [subject: string, ...hand: Hand];
    /** World hand frame from a pose on the canonical rig. */
    posed: Hand;
    /** World hand frame from resolved bone slots. */
    resolved: Hand;
  }
}
