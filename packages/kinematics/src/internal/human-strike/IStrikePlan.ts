import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IStrikePlan {
  /** Null for a blow of the head, the pelvis, the chest or the back, which the trunk carries. */
  readonly limb: AutoMovieHumanLimb | null;
  readonly side: AutoMovieHumanSide | null;
  readonly goal: IAutoMovieMotionHumanEffectorGoal;
  readonly start: number;
  readonly delivery: number;
  readonly contact: number;
  readonly turn: number;
  readonly back?: number;
  readonly end: number;
  readonly direction: IAutoMovieVector3;
  /** Contact speed in m/s. Absent, `peak` gives it, and without both the length and time of the delivery. */
  readonly speed?: number;
  readonly peak?: { readonly range: IAutoMovieMotionHumanVariation.IRange; readonly share?: number };
  /** Metres run past the contact, null for as far as the speed carries the part. */
  readonly follow: number | null;
  readonly brace?: { readonly flexion: number; readonly twist: number };
  readonly feint?: number;
  readonly clearance?: number;
  readonly stop?: true;
  readonly graze?: true;
  /** The part is driven to a point and meets nothing there. */
  readonly extend?: true;
  readonly swing?: number;
  readonly windup?: IAutoMovieMotionHumanReach.IWindup;
  readonly bend?: IAutoMovieMotionHumanReach.IElbow;
  readonly taken?: true;
  /** How the blow follows its target, `IAutoMovieMotionHumanWeapon.IStrike.tracking`. */
  readonly tracking: "live" | "corrected" | "launch";
  /** World displacements in film seconds that the author adds to the blow. */
  readonly corrections: readonly { readonly start: number; readonly displacement: IAutoMovieVector3 }[];
  /** The declared spread about the aim, with the skill that replaces the performer's. */
  readonly spread?: { readonly variation: number; readonly skill?: number };
}
