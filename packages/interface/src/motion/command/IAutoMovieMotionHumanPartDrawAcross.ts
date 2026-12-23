import type { AutoMovieHumanSide } from "../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTargetSite } from "../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanReach } from "../human/reach/IAutoMovieMotionHumanReach";

/**
 * Draw the straight edge of a held prop across one point of a bar.
 *
 * The edge comes down on the bar, slides over the point without leaving it, and
 * lifts clear. The compiler measures the edge and the bar.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartDrawAcross<
  Instant extends string = string,
> {
  /** The operation that produces the part. */
  readonly type: "drawAcross";

  /** The edge, the bar, the stroke and its instants on the enclosing clock. */
  readonly props: IAutoMovieMotionHumanPartDrawAcross.IProps<Instant>;
}

/** Inputs of {@link IAutoMovieMotionHumanPartDrawAcross}. */
export namespace IAutoMovieMotionHumanPartDrawAcross {
  /** The edge, the bar, the stroke and its instants. */
  export interface IProps<Instant extends string = string> {
    /** The hand that holds the prop. */
    readonly side: AutoMovieHumanSide;

    /** The held prop and the sites its edge runs between. */
    readonly edge: {
      /** The held prop's subject. */
      readonly prop: string;

      /** The site shares are measured from, its +Y out of the edge. */
      readonly from: string;

      /** The site the edge runs to. */
      readonly to: string;
    };

    /** A bar site whose +X follows the bar and +Y faces out. */
    readonly bar: IAutoMovieMotionFrameTargetSite & { entity: string };

    /**
     * The crossed point, a signed share of the bar's length from its centre.
     *
     * @minimum -0.5
     * @maximum 0.5
     */
    readonly at: number;

    /** Turn of the edge about the bar, degrees; 0 lays it along the bar's +Z. */
    readonly tilt: number;

    /** The shares of the edge on the point as the stroke opens and closes. */
    readonly travel: readonly [from: number, to: number];

    /**
     * How far out from the bar the edge waits and lifts, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly clearance: number;

    /** The elbow's bend; the side the entry pose bends to when absent. */
    readonly elbow?: IAutoMovieMotionHumanReach.IElbow;

    /** The edge waits clear of the bar. */
    readonly ready: Instant;

    /** The edge meets the bar and starts to slide. */
    readonly start: Instant;

    /** The slide ends and the edge leaves the bar. */
    readonly end: Instant;

    /** The edge is clear of the bar again. */
    readonly lifted: Instant;
  }
}
