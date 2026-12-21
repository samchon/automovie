import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBase,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Planned four-beat fixed-ladder climb clock and resolved ladder geometry. */
export interface ILadderClimbClock {
  readonly ladder: string;
  readonly grips: "rungs" | "rails";
  readonly rungs: number;
  readonly rungRadius: number;
  readonly standoff: number;
  readonly footBreadth: number;
  readonly forefoot: number;
  readonly handBreadth: number;
  readonly clearWidth: number;
  readonly spacing: number;
  readonly ladderCenter: IAutoMovieVector3;
  /** Unit horizontal normal pointing from the ladder plane toward the climber. */
  readonly front: IAutoMovieVector3;
  /** Unit horizontal axis pointing to the climber's anatomical left (+X in climber frame). */
  readonly climberLeft: IAutoMovieVector3;
  /** Upright yaw frame facing straight into the ladder (-front). */
  readonly climbRotation: IAutoMovieRigidTransform["rotation"];
  readonly rails: Record<AutoMovieHumanSide, {
    readonly site: string;
    readonly position: IAutoMovieVector3;
    readonly radius: number;
    readonly topY: number;
  }>;
  readonly rungSites: readonly {
    readonly index: number;
    readonly site: string;
    readonly position: IAutoMovieVector3;
  }[];
  readonly landing?: {
    readonly prop: string;
    readonly point: string;
    readonly frame: IAutoMovieRigidTransform;
    readonly stand: IAutoMovieVector3;
  };
  /** Starting hand rung index (1-based) for rungs grips, or initial hand height for rails grips. */
  readonly startHandRung: number;
  readonly startHandHeight: number;
  readonly entry: IAutoMovieRigidTransform;
  readonly exit: IAutoMovieRigidTransform;
  readonly exitBase: IAutoMovieMotionHumanBase.Kind;
  readonly startName: string;
  readonly endName: string;
  readonly seconds: number;
  readonly beats: readonly ILadderClimbClock.IBeat[];
  readonly anchors: Readonly<Record<string, number>>;
  readonly events: readonly { readonly name: string; readonly filmSecond: number }[];
}

export namespace ILadderClimbClock {
  export type Limb = "leftHand" | "rightHand" | "leftFoot" | "rightFoot";

  export interface IBeat {
    readonly kind: "handsOn" | "move" | "handsFree";
    readonly limb?: Limb;
    readonly start: number;
    readonly end: number;
    /** Target rung (1-based) when moving to a rung, or height when moving along a rail. */
    readonly rung?: number;
    readonly height?: number;
    readonly onRail?: boolean;
    readonly onLanding?: boolean;
  }
}
