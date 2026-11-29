import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieMotionCycle } from "./IAutoMovieMotionCycle";
import type { IAutoMovieMotionGround } from "./IAutoMovieMotionGround";

/**
 * Data and callback contracts of one limb's stride plan: where and when a foot,
 * hoof or paw is planted on the ground and how it swings between plants, for
 * any legged entity.
 *
 * `AutoMovieEngineMotionStride.plan` reads them. A stance is a window of the
 * limb's cycle set by its touchdown phase and duty factor, the two variables of
 * Hildebrand's gait diagram (Hildebrand 1965). The plant is the neutral point
 * of Raibert's foot placement (Raibert 1986): where the limb's mount is at the
 * middle of the stance, so the leg sweeps symmetrically under it.
 */
export namespace IAutoMovieMotionStride {
  /** One limb's stride to plan. */
  export interface IProps {
    /**
     * The world frame the limb is mounted on at a film second, such as a trunk
     * or a pelvis; its `+Z` is forward and its `+Y` is up.
     */
    carrier: (seconds: number) => IAutoMovieTransform;

    /**
     * The point in the carrier's frame that the foot is planted under, metres,
     * such as the hip or shoulder's projection with the stance width. Its
     * height is ignored: the plant lies on the ground.
     */
    mount: IAutoMovieVector3;

    /**
     * The gait's planned cycle, one turn per stride, whose continuous `turns`
     * and inverse `when` time the stances.
     */
    cycle: IAutoMovieMotionCycle.IPlanned;

    /**
     * The limb's row of the cycle's Hildebrand footfall table: its touchdown
     * share in `[0, 1)` and its duty factor in `(0, 1)`, the share of the
     * cycle the foot is planted; above 0.5 is a walk (Hildebrand 1965).
     */
    footfall: IAutoMovieMotionCycle.IFootfall;

    /** The swing's apex height above the line between plants, metres; nonnegative. */
    lift: number;

    /** The ground the foot is planted on; level at `y = 0` when absent. */
    ground?: IAutoMovieMotionGround;

    /** The first film second the plan covers. */
    from: number;

    /** The last film second the plan covers; not before `from`. */
    to: number;
  }

  /** One planted window of the foot. */
  export interface IStance {
    /** The stance's cycle index: touchdown at turns `index + touchdown`. */
    index: number;

    /** The touchdown, film seconds. */
    start: number;

    /**
     * The lift-off, film seconds; `Infinity` when the cycle stops before it,
     * so the foot stays planted.
     */
    end: number;

    /**
     * The plant, world metres: the mount's plan position at the stance's
     * middle second, on the ground. A stance that never ends takes the middle
     * of its part inside the planned window.
     */
    position: IAutoMovieVector3;

    /**
     * The foot's heading, degrees about world `+Y` from `+Z` toward `+X`: the
     * carrier's heading at the stance's middle second.
     */
    heading: number;
  }

  /** The foot at one film second. */
  export interface IFoot {
    /** The foot's position, world metres. */
    position: IAutoMovieVector3;

    /** Its heading, degrees about world `+Y` from `+Z` toward `+X`. */
    heading: number;

    /** Whether it is planted. */
    planted: boolean;

    /**
     * The stance it is planted in, or for a swinging foot the stance it left;
     * an index into `IPlan.stances`.
     */
    stance: number;

    /** The swing's progress, 0 at lift-off to 1 at touchdown; 0 while planted. */
    swing: number;
  }

  /** A planned stride. */
  export interface IPlan {
    /**
     * Every stance that overlaps the planned window or bounds a swing inside
     * it, in time order.
     */
    stances: IStance[];

    /**
     * The foot at a film second, clamped to the planned window; the same for
     * repeated, shuffled and any-rate reads.
     */
    sample: (seconds: number) => IFoot;
  }

  /** A planned stride. */
  export interface ISuccess {
    /** The discriminator. */
    success: true;

    /** The plan. */
    value: IPlan;
  }

  /** A stride outside the plan's domain. */
  export interface IFailure {
    /** The discriminator. */
    success: false;

    /** Which condition the stride breaks. */
    reason: string;
  }
}
