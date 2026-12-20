import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";
import type { AutoMovieHumanLimb } from "../human/body/AutoMovieHumanLimb";
import type { IAutoMovieHumanLimbGoal } from "../human/body/IAutoMovieHumanLimbGoal";

/** A wrist or ankle placement with explicit contact and bend constraints. */
export interface IAutoMovieMotionHumanPartLimb<Instant extends string = string> {
  readonly type: "limb";
  readonly props: {
    readonly limb: AutoMovieHumanLimb;
    readonly start: Instant;
    readonly end: Instant;
    /**
     * Point, bend and rotation use this moving frame or world when absent.
     * Contact and limit points remain effector-local, in metres.
     */
    readonly on?: IAutoMovieMotionFrameTarget;
    readonly goal: IAutoMovieMotionHumanPartLimb.IGoal;
    /**
     * Named alternatives shared across limbs and instants. Choose the same
     * alternative id for every participant, or refuse the complete hold.
     */
    readonly alternatives?: {
      readonly group: string;
      readonly goals: Readonly<Record<string, IAutoMovieMotionHumanPartLimb.IGoal>>;
    };
  };
}

export namespace IAutoMovieMotionHumanPartLimb {
  /** Require a new solve from authored data, without a placed body or solver seed. */
  export interface IGoal extends Pick<IAutoMovieHumanLimbGoal,
    "point" | "bend" | "bendPlaced" | "reach" | "elbow" | "rotation" | "planted" | "contact"
    | "limits" | "restsOwn" | "clearance" | "touch" | "freedom"
  > {
    /** Names of bodies that must stay clear over the whole fit. */
    readonly clear?: readonly string[];
    /** Permitted support contacts, independent of clearance exclusions. */
    readonly supports?: readonly IAutoMovieMotionFrameTarget[];
  }
}
