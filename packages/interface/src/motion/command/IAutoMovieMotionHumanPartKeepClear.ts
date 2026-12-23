import type { AutoMovieHumanoidRegion } from "../../skeleton/AutoMovieHumanoidRegion";
import type { IAutoMovieMotionFrameTarget } from "../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionObstacleAperture } from "../schedule/IAutoMovieMotionObstacleAperture";

/**
 * Keep parts of the body off an obstacle while the body passes it: the head
 * under a lintel, the knees past a car's sill, the shoulders through a doorway.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartKeepClear<
  Instant extends string = string,
> {
  /** Operation requested by a reached input. */
  readonly type: "keepClear";

  /** The kept parts, the obstacle, the gap and the passage. */
  readonly props: {
    /**
     * The parts of the body kept clear.
     *
     * @minItems 1
     */
    readonly regions: readonly AutoMovieHumanoidRegion[];

    /**
     * The obstacle: a surface to stay in front of, a thing to miss or an opening
     * to fit through.
     */
    readonly obstacle:
      | IAutoMovieMotionHumanPartKeepClear.ISurface
      | IAutoMovieMotionHumanPartKeepClear.IEntity
      | IAutoMovieMotionHumanPartKeepClear.IAperture
      | IAutoMovieMotionHumanPartKeepClear.IOpening;

    /**
     * Minimum separation in metres throughout the passage. If omitted, use
     * the applicable sourced `clearance.margin` when supplied. The parts must
     * stay strictly clear even with zero margin or no declared margin.
     * Isolated samples cannot establish clearance between them.
     *
     * @minimum 0
     */
    readonly gap?: number;

    /** The instant the body reaches the obstacle. */
    readonly start: Instant;

    /** The instant it has passed. */
    readonly end: Instant;
  };
}

/** The obstacles of {@link IAutoMovieMotionHumanPartKeepClear}. */
export namespace IAutoMovieMotionHumanPartKeepClear {
  /** A surface or edge the body stays on one side of. */
  export interface ISurface {
    /** Discriminator. */
    readonly type: "surface";

    /** The surface's frame, read live, with +Y toward the body. */
    readonly frame: IAutoMovieMotionFrameTarget;
  }

  /** A thing the body passes without touching any of it, such as a high-jump bar. */
  export interface IEntity {
    /** Discriminator. */
    readonly type: "entity";

    /** The thing's subject. */
    readonly entity: string;
  }

  /** An opening the body fits through. */
  export interface IAperture {
    /** Discriminator. */
    readonly type: "aperture";

    /** The subject that holds the opening. */
    readonly entity: string;

    /** The opening's id; the subject's only one when absent. */
    readonly id?: string;
  }

  /** An opening the body fits through, stated by its own measure. */
  export interface IOpening {
    /** Discriminator. */
    readonly type: "opening";

    /** The opening, where it stands as the passage starts. */
    readonly opening: IAutoMovieMotionObstacleAperture;
  }
}
