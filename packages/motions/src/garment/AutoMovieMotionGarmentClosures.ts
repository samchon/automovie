import type {
  IAutoMovieConstraintError,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentTopology,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareGarmentClosures } from "../internal/garment-closures/prepareGarmentClosures";

/** Material contacts for an ordered zipper or independently operated buttons. */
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

  export type ICommand = IButton | IZip | IRelease;

  export interface IButtons {
    readonly type: "buttons";
    /** Radius in metres, shared by all buttons. */
    readonly radius: number;
  }

  export interface IZipper {
    readonly type: "zipper";
    /** Largest separation the slider can accept between opposing teeth, in metres. */
    readonly width: number;
  }

  export type IMechanism = IButtons | IZipper;

  export interface IReaction {
    readonly id: string;
    /** Impulse in N s on the left particle. The right receives its negative. */
    readonly impulse: IAutoMovieVector3;
  }

  export interface IFrame {
    /** Projected world XYZ triples in the original physical order. */
    readonly positions: Float64Array;
    readonly reactions: readonly IReaction[];
    /** World position of the slider, including during a pause. */
    readonly slider: IAutoMovieVector3 | null;
    /** Continue from here or retain an earlier state for a separate branch. */
    readonly next: IState;
  }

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
   * Bind retained material vertices once. Zipper teeth follow contiguous
   * opposite rim directions from the lower stop. The first state is open.
   * Preparation visits the topology and sites. Each step copies one pose
   * and visits the track, without searching the mesh again.
   */
  export function prepare(
    topology: IAutoMovieGarmentTopology,
    sites: readonly IAutoMovieGarmentClosure[],
    mechanism: IMechanism,
  ): IAutoMovieResult<IState, IAutoMovieConstraintError, null> {
    return prepareGarmentClosures(topology, sites, mechanism);
  }
}
