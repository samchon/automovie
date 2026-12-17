import type { IAutoMovieMotionError } from "../../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../../errors/IAutoMovieResult";
import type { IAutoMovieRigidTransform } from "../../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionHumanActionContext } from "../../action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanActionLaw } from "../../action/IAutoMovieMotionHumanActionLaw";
import type { IAutoMovieMotionHumanActionPlan } from "../../action/IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieMotionHumanBody } from "../../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanObject } from "../../performance/IAutoMovieMotionHumanObject";
import type { IAutoMovieMotionHumanProp } from "../interaction/IAutoMovieMotionHumanProp";
import type { IAutoMovieMotionHumanAidWalkHeld } from "./IAutoMovieMotionHumanAidWalkHeld";
import type { IAutoMovieMotionHumanAidWalkWalker } from "./IAutoMovieMotionHumanAidWalkWalker";

/** A held prop's support order and a sequence of authored floor stations. */
export type IAutoMovieMotionHumanAidWalk =
  | IAutoMovieMotionHumanAidWalkHeld
  | IAutoMovieMotionHumanAidWalkWalker;

/** The aid alternatives and floor stations of the aided walk. */
export namespace IAutoMovieMotionHumanAidWalk {
  /** A single-grip aid's kind. */
  export type HeldKind = "cane" | "crutch";

  /** What every aided walk names: the prop and the floor stations. */
  export interface ICommon {
    /**
     * The staged prop with its floor track. A cane or crutch declares a grip
     * and a tip. A walker declares two grips and a common floor tip.
     */
    prop: string;

    /** Consecutive floor stations of the body, from the held standing pose. */
    stations: readonly IStation[];

    /**
     * The entry station's world floor point, metres: where the body stands at
     * entry, from which every station's `x` and `z` are measured and about
     * which its `turn` carries the body, its feet and its aid as one rigid
     * whole. Absent, the feet turn about their own midpoint and the aid about
     * its own staged frame, which matches only a walk that never turns.
     */
    origin?: IAutoMovieVector3;
  }

  /** A standing performer's placement and the physical aid to enter. */
  export interface IEntry {
    /** The performer whose arm will pass through the cuff. */
    body: IAutoMovieMotionHumanBody;
    /** World point under the performer in metres. */
    at: IAutoMovieVector3;
    /** Heading in degrees about the upright world axis. */
    yaw: number;
    /** The staged model with its grip, cuff and collision shapes. */
    model: IAutoMovieMotionHumanObject.IModel;
  }

  /** Read the aid's rigid world frame at a film second and its fitted opening. */
  export type Track = IAutoMovieMotionHumanProp.IMotion;

  /** The aided-walk law and the prop track that moves its aid on the same clock. */
  export interface ILaw extends Omit<
    IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanAidWalk>,
    "plan"
  > {
    /** Prepare the body over the stations that were admitted. */
    plan(
      context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
    ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null>;

    /**
     * From the aid's staged floor frame, the walk's parameters and the walk's
     * first film second (zero when absent), the aid's world frame in metres at
     * each film second.
     */
    track: (
      start: IAutoMovieRigidTransform,
      props: IAutoMovieMotionHumanAidWalk,
      startsAt?: number,
      entry?: IEntry,
    ) => IAutoMovieResult<Track, IAutoMovieMotionError, Track | null>;
  }

  /** A floor endpoint, the film time to reach it and an optional grounded hold. */
  export interface IStation {
    /** World X displacement from the entry station, in metres. */
    x: number;

    /** World Z displacement from the entry station, in metres. */
    z: number;

    /**
     * Heading change relative to the action entry, in degrees. Defaults to
     * zero.
     */
    turn?: number;

    /**
     * Positive film seconds to advance the aid and both feet once.
     *
     * @exclusiveMinimum 0
     */
    duration: number;

    /** An aid-first step with an authored period of supported travel. */
    brace?: IBrace;

    /**
     * Nonnegative film seconds after both feet reach this station. The
     * aid and both feet stay planted and the chosen hands keep their grips. A
     * positive hold emits `aidPauseN` and `aidResumeN`, where `N` is the
     * station number starting at one. The default is zero.
     *
     * @minimum 0
     */
    pause?: number;
  }

  /** The timing and support share for one displayed braced station. */
  export interface IBrace {
    /**
     * Positive seconds of aid travel while both feet stay planted.
     *
     * @exclusiveMinimum 0
     */
    advance: number;

    /**
     * Positive seconds from planting the aid to loading it and taking the first step.
     *
     * @exclusiveMinimum 0
     */
    settle: number;

    /**
     * Positive seconds of the first step. The second step takes the rest of the station.
     *
     * @exclusiveMinimum 0
     */
    lead: number;

    /**
     * Total aid load during the two steps, as a share of body weight strictly between 0 and 1.
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    load: number;
  }
}
