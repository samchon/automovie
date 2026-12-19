import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionMovementClothClosure,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionGarmentCompiler } from "../compiler/AutoMovieMotionGarmentCompiler";

/** Declares the buttons or the zipper of a garment worked by hand. */
export namespace AutoMovieMotionGarmentClosures {
  /** Measured hand contacts in the current world frame, in metres. */
  export interface IContact {
    readonly grip: IAutoMovieVector3;
    readonly brace: IAutoMovieVector3;
  }

  /** A spherical button passes through a circular aperture on the right panel. */
  export interface IButton extends IContact {
    readonly type: "button";
    readonly id: string;
    readonly close: boolean;
    /** End of the straight stroke of the button centre starting at grip. */
    readonly end: IAutoMovieVector3;
    /** Free aperture radius measured at this pose, in metres. */
    readonly aperture: number;
  }

  /** Travel in material metres from the first tooth, in either direction. */
  export interface IZip extends IContact {
    readonly type: "zip";
    readonly travel: number;
  }

  /** Remove both hand contacts while retaining engaged constraints. */
  export interface IRelease {
    readonly type: "release";
  }

  /** One stroke on the closure. */
  export type ICommand = IButton | IZip | IRelease;

  /** Buttons of one shared radius. */
  export interface IButtons {
    readonly type: "buttons";
    /** Radius in metres, shared by all buttons. */
    readonly radius: number;
  }

  /** A zipper with one slider. */
  export interface IZipper {
    readonly type: "zipper";
    /** Largest separation the slider can accept between opposing teeth, in metres. */
    readonly width: number;
  }

  /** The closure's mechanism. */
  export type IMechanism = IButtons | IZipper;

  /** The impulse that holds one engaged pair. */
  export interface IReaction {
    readonly id: string;
    /** Impulse in N s on the left particle. The right receives its negative. */
    readonly impulse: IAutoMovieVector3;
  }

  /** The projected material after one stroke. */
  export interface IFrame {
    /** Projected world XYZ triples in the original physical order. */
    readonly positions: Float64Array;
    readonly reactions: readonly IReaction[];
    /** World position of the slider, including during a pause. */
    readonly slider: IAutoMovieVector3 | null;
    /** Continue from here or retain an earlier state for a separate branch. */
    readonly next: IState;
  }

  /** The engaged sites and the next stroke. */
  export interface IState {
    readonly engaged: readonly string[];
    /** Current slider travel and upper stop in metres, zero for buttons. */
    readonly travel: number;
    readonly stop: number;
    /**
     * Resolve an event during preparation of a material history.
     *
     * Supply unconstrained world XYZ triples and a positive step in seconds.
     * A refusal leaves all input positions and this state unchanged.
     */
    readonly step: (
      positions: ArrayLike<number>,
      duration: number,
      command: ICommand,
    ) => IAutoMovieResult<IFrame, IAutoMovieConstraintError, null>;
  }

  /**
   * Close or open the closure sites of a garment, one stroke after another.
   *
   * Given declaration props, each stroke names the site or the travel, the hand
   * that grips, the hand that braces, and the film seconds it takes; the result
   * is the closures' movement. Given a topology, its sites and the mechanism,
   * the compiler binds retained material vertices once and returns the open
   * state; each step copies one pose and visits the track without searching
   * the mesh again. Zipper teeth follow the order of `sites` from the lower
   * stop. A release lets both hands go and keeps the engaged sites engaged.
   *
   * @param props The garment, who works it, its closure sites and mechanism,
   *   and the strokes.
   * @returns The closures' movement.
   */
  export function prepare(
    props: Omit<IAutoMovieMotionMovementClothClosure, "type">,
  ): IAutoMovieMotionMovementClothClosure;
  export function prepare(
    topology: IAutoMovieGarmentTopology,
    sites: readonly IAutoMovieGarmentClosure[],
    mechanism: IMechanism,
  ): IAutoMovieResult<IState, IAutoMovieConstraintError, null>;
  export function prepare(
    input: Omit<IAutoMovieMotionMovementClothClosure, "type"> | IAutoMovieGarmentTopology,
    sites?: readonly IAutoMovieGarmentClosure[],
    mechanism?: IMechanism,
  ):
    | IAutoMovieMotionMovementClothClosure
    | IAutoMovieResult<IState, IAutoMovieConstraintError, null> {
    if (sites !== undefined && mechanism !== undefined)
      return AutoMovieMotionGarmentCompiler.closures(input as IAutoMovieGarmentTopology, sites, mechanism);
    return { type: "clothClosure", ...(input as Omit<IAutoMovieMotionMovementClothClosure, "type">) };
  }
}
