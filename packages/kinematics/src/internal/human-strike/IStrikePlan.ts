import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IStrikePlan {
  readonly limb: AutoMovieHumanLimb;
  readonly side: AutoMovieHumanSide;
  readonly goal: IAutoMovieMotionHumanEffectorGoal;
  readonly start: number;
  readonly delivery: number;
  readonly contact: number;
  readonly turn: number;
  readonly back?: number;
  readonly end: number;
  readonly direction: IAutoMovieVector3;
  readonly speed: number;
  readonly follow: number;
  readonly braking?: "rational";
  readonly brace?: { readonly flexion: number; readonly twist: number };
  readonly feint?: number;
  readonly clearance?: number;
  readonly stop?: true;
  readonly swing?: number;
  readonly windup?: IAutoMovieMotionHumanReach.IWindup;
  readonly pole?: IAutoMovieMotionFrameTarget;
  readonly taken?: true;
  readonly launch: boolean;
}
