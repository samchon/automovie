import type { AutoMovieCoreGarmentBudget } from "@automovie/core";
import type {
  IAutoMovieError,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentTopology,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICurvedTrack } from "../internal/motion-compiler/garment/ICurvedTrack";
import { prepareGarmentCarry } from "../internal/motion-compiler/garment/prepareGarmentCarry";
import { recordFollowedGarment } from "../internal/motion-compiler/garment/recordFollowedGarment";
import { recordGarmentHistory } from "../internal/motion-compiler/garment/recordGarmentHistory";
import type { AutoMovieMotionGarmentDressing } from "./AutoMovieMotionGarmentDressing";

/** Declares how a worn garment moves with its wearer, and records its poses. */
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

  /** A followed garment staged in a performance, and its generation names. */
  export interface IFollowed {
    /** The prop's subject: the garment the film stages with the movement. */
    readonly subject: string;
    readonly item: string;
    readonly cut: string;
    /** The material generation, matched by the layer's finish id. */
    readonly material: string;
    /** The movement the prop declares, from {@link follow}. */
    readonly movement: IAutoMovieMotionMovementClothFollow;
  }

  /**
   * Read a followed garment from its compiled performance as a history.
   *
   * The performance solves the cloth once from its wearer's displayed bones.
   * The history reads that solve by film second for the garment layers of
   * `AutoMovieRenderGarment.prepare` and `AutoMovieExport.garmentSource`;
   * sampling performs no solve.
   *
   * @param performance The performance whose film staged the garment.
   * @param props The garment's prop subject, names and movement.
   * @returns The history from 0 to the performance's end, or the soft
   *   findings with whatever of it still plays.
   */
  export function record(
    performance: Pick<IAutoMovieMotionHumanPerformance.IView, "soft" | "end">,
    props: IFollowed,
  ): IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieMotionError, IAutoMovieGarmentHistory | null> {
    return recordFollowedGarment(performance, props);
  }

  /** One support change of a recorded garment track. */
  export interface IBoundary {
    /** Production second in strictly increasing order. */
    readonly time: number;
    /** Identity of the wearer generation, hand or hanger from this key onward. */
    readonly support: string;
  }

  /** The garment positions fitted at one boundary. */
  export interface IFit {
    /** Physical XYZ triples evaluated from the displayed pose and placement. */
    readonly positions: ArrayLike<number>;
    /** If supplied, must be the prepared topology of this track. */
    readonly topology?: IAutoMovieGarmentTopology;
  }

  /** A garment whose poses are fitted and checked at its boundaries. */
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

  /** A recorded history, or the accepted prefix of a refused one. */
  export type Result = IAutoMovieResult<IAutoMovieGarmentHistory, IAutoMovieError, IAutoMovieGarmentHistory | null>;

  /**
   * Record a garment's accepted poses once.
   *
   * Validates identifiers, clock and cost before any fit. On a live failure it
   * retains only the accepted prefix. Sampling performs no placement or solve.
   * Prepare again after changing any input generation.
   *
   * @param track The garment, its boundaries, fit and check.
   * @returns The garment history.
   */
  export function prepare(track: ITrack | ICurvedTrack): Result {
    return recordGarmentHistory(track);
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

  /** A carried garment history with its physical reader. */
  export interface ICarried extends IAutoMovieGarmentHistory {
    /** Read physical positions and velocities without deriving a draw mesh. */
    readonly read: AutoMovieMotionGarmentDressing.IParams["read"];
  }

  /**
   * Carry a garment of fixed shape on a moving support.
   *
   * The compiler times the support motion before the shape is fitted once at
   * entry.
   *
   * @param track The garment, its support offsets, shape and check.
   * @returns The carried history.
   */
  export function carry(
    track: ICarry,
  ): IAutoMovieResult<ICarried, IAutoMovieError, null> {
    return prepareGarmentCarry(track);
  }
}
