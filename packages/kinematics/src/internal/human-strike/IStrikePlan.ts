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
  readonly launch: boolean;
}
