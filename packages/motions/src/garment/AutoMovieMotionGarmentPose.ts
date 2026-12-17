import type { AutoMovieCoreGarmentBudget } from "@automovie/core";
import type {
  IAutoMovieError,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICurvedTrack } from "../internal/garment-history/ICurvedTrack";
import { garmentPose } from "../internal/garment-history/garmentPose";
import { prepareGarmentCarry } from "../internal/garment-history/prepareGarmentCarry";
import type { AutoMovieMotionGarmentDressing } from "./AutoMovieMotionGarmentDressing";

/** Record accepted poses once. Reprepare after changing any input generation. */
export namespace AutoMovieMotionGarmentPose {
  /**
   * Hang cloth from a moving body: a skirt on its band, a cape on its shoulders.
   *
   * @param props The garment, with its attachments as anchors, and the wearer.
   * @returns The cloth's movement.
   */
  export function follow(
    props: Omit<IAutoMovieMotionMovementClothFollow, "type">,
  ): IAutoMovieMotionMovementClothFollow {
    return { type: "clothFollow", ...props };
  }

  export interface IBoundary {
    /** Production second in strictly increasing order. */
    readonly time: number;
    /** Identity of the wearer generation, hand or hanger from this key onward. */
    readonly support: string;
  }

  export interface IFit {
    /** Physical XYZ triples evaluated from the displayed pose and placement. */
    readonly positions: ArrayLike<number>;
    /** If supplied, must be the prepared topology of this track. */
    readonly topology?: IAutoMovieGarmentTopology;
  }

  export interface ITrack {
    readonly subject: string;
    readonly item: string;
    readonly cut: string;
    readonly material: string;
    readonly topology: IAutoMovieGarmentTopology;
    readonly boundaries: readonly IBoundary[];
    readonly limit: AutoMovieCoreGarmentBudget.ICost;
    /** Called once per visited boundary, in time order. */
    readonly fit: (
      boundary: IBoundary,
    ) => IAutoMovieResult<IFit, IAutoMovieError, null>;
    /**
     * Admit the entire linear interval against the performed pose, including
     * coverage, seam and clearance requirements. Return a finding if a new
     * boundary is needed. Borrow both buffers for this call only.
     */
    readonly check: (start: IBoundary, end: IBoundary, a: ArrayLike<number>, b: ArrayLike<number>) =>
      IAutoMovieResult<unknown, IAutoMovieError, unknown>;
  }

  export type Result = IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieError, IAutoMovieGarmentHistory | null>;

  /**
   * Validate identifiers, clock and cost before any fit. On a live failure
   * retain only the accepted prefix. Sampling performs no placement or solve.
   */
  export function prepare(track: ITrack | ICurvedTrack): Result {
    return garmentPose(track);
  }

  /** Translation of a shape fixed in its support frame, without rotation or drape. */
  export interface ICarry extends Omit<ITrack, "boundaries" | "check"> {
    /** Displacements from the displayed entry in world metres. Start at zero. */
    readonly boundaries: readonly (IBoundary & { readonly offset: IAutoMovieVector3 })[];
    /** Stop at every key, or pass through every transfer at the same velocity. */
    readonly shape: "minimumJerk" | "linear";
    /** Validate the whole sweep on the supplied production clock. */
    readonly check: (start: IBoundary, end: IBoundary, a: ArrayLike<number>, b: ArrayLike<number>,
      sweep: ISweep) => ReturnType<ITrack["check"]>;
  }

  /** Shared support displacement for every physical vertex of a carried cut. */
  export interface ISweep {
    /** Maximum departure in metres from the chord between these two endpoints. */
    readonly deviation: number;
    /** Displacement from the initial entry at a production second inside this interval. */
    readonly at: (t: number) => IAutoMovieVector3;
  }

  export interface ICarried extends IAutoMovieGarmentHistory {
    /** Read physical positions and velocities without deriving a draw mesh. */
    readonly read: AutoMovieMotionGarmentDressing.IParams["read"];
  }

  /** Compile support motion before fitting the fixed shape once at entry. */
  export function carry(
    track: ICarry,
  ): IAutoMovieResult<ICarried, IAutoMovieError, null> {
    return prepareGarmentCarry(track);
  }
}
