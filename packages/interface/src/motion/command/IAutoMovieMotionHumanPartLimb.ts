import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";
import type { AutoMovieHumanLimb } from "../human/body/AutoMovieHumanLimb";
import type { IAutoMovieHumanLimbGoal } from "../human/body/IAutoMovieHumanLimbGoal";
import type { IAutoMovieMotionHumanPosture } from "../human/posture/IAutoMovieMotionHumanPosture";

/**
 * A wrist or ankle placement with explicit contact and bend constraints.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartLimb<
  Instant extends string = string,
> {
  readonly type: "limb";
  readonly props: IAutoMovieMotionHumanPartLimb.IProps<Instant>;
}

export namespace IAutoMovieMotionHumanPartLimb {
  /** Keyed and settled goals share the same boundary as an individual reach. */
  export interface IPosture extends Omit<
    IAutoMovieMotionHumanPosture,
    "limbs"
  > {
    readonly limbs: Partial<Record<AutoMovieHumanLimb, IAutoMovieMotionHumanPartLimb.IPositionedGoal>>;
  }

  export interface IPositionedGoal extends IAutoMovieMotionHumanPartLimb.IGoal {
    /** A bone on the performer, relative to the posture's frame. */
    readonly on?: IAutoMovieHumanLimbGoal["on"];
    readonly alternatives?: IAutoMovieMotionHumanPartLimb.IAlternatives;
  }

  /** Require a new solve from authored data, without a placed body or solver seed. */
  export interface IGoal extends Pick<IAutoMovieHumanLimbGoal,
    "point" | "bend" | "bendPlaced" | "reach" | "elbow" | "rotation" | "planted" | "contact"
    | "limits" | "restsOwn" | "clearance" | "touch" | "freedom"
  > {
    /** Placed colliders, solver choices and prior fits belong to the compiler. */
    readonly family?: never;
    readonly reference?: never;
    readonly seed?: never;
    readonly clearExternal?: never;
    readonly clearanceOn?: never;
    readonly rests?: never;
    /** Names of bodies that must stay clear over the whole fit. */
    readonly clear?: readonly string[];
    /** Permitted support contacts, independent of clearance exclusions. */
    readonly supports?: readonly IAutoMovieMotionFrameTarget[];
  }

  export interface IProps<Instant extends string> {
    readonly limb: AutoMovieHumanLimb;
    readonly start: Instant;
    readonly end: Instant;
    /**
     * Point, bend and rotation use this moving frame or world when absent.
     *
     * Contact and limit points remain effector-local, in metres.
     */
    readonly on?: IAutoMovieMotionFrameTarget;
    readonly goal: IAutoMovieMotionHumanPartLimb.IGoal;
    /**
     * Named alternatives shared across limbs and instants.
     *
     * Choose the same alternative id for every participant, or refuse the complete hold.
     */
    readonly alternatives?: IAutoMovieMotionHumanPartLimb.IAlternatives;
  }

  export interface IAlternatives {
    readonly group: string;
    readonly goals: Readonly<Record<string, IAutoMovieMotionHumanPartLimb.IGoal>>;
  }
}
