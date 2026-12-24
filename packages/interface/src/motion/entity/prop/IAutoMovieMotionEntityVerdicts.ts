import type { IAutoMovieModel } from "../../../model/IAutoMovieModel";
import type { IAutoMoviePhysicalShape } from "../../../physics/IAutoMoviePhysicalShape";
import type { IAutoMovieMotionEntityPlan } from "./IAutoMovieMotionEntityPlan";

/**
 * The inputs of `AutoMovieMotionEntityVerdicts` in `@automovie/motions`, which
 * reports where an entity's planned motion meets the ground.
 */
export namespace IAutoMovieMotionEntityVerdicts {
  /** What a report reads. */
  export interface IProps<Link extends string> {
    /** The name the findings carry for the entity. */
    subject: string;

    /** The entity's motion. */
    plan: IAutoMovieMotionEntityPlan<Link>;

    /** The model the entity draws, at rest (`AutoMovieCoreEntity.prepareDraw`). */
    model: IAutoMovieModel;

    /**
     * The model's solids at rest, in its own frame, each named by the part it
     * belongs to (`AutoMovieArchetype.shapes`); a part with none is not read
     * against the ground.
     */
    shapes: readonly IAutoMoviePhysicalShape[];

    /**
     * The windows an effector is planted over, film seconds, such as a legged
     * plan's stances (`IAutoMovieMotionLegged.IPlan.stances`); none when
     * absent.
     */
    stances?: readonly IStance[];

    /** The ground's height under a point, metres; level at 0 when absent. */
    ground?: (x: number, z: number) => number;

    /**
     * Frames read a second; 24 when absent.
     *
     * @todo Waits for the engine to refuse a measurement without this value by
     *   its name; then this field is required and its default goes.
     */
    rate?: number;

    /** The first film second read; the plan's start when absent. */
    start?: number;

    /** The last film second read; the plan's end when absent. */
    end?: number;
  }

  /** A window an effector is planted over. */
  export interface IStance {
    /** The effector's id. */
    effector: string;

    /** The touchdown, film seconds. */
    start: number;

    /** The lift-off, film seconds; `Infinity` for one that stays down. */
    end: number;
  }
}
