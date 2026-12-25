import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieFrameReference,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

import { prepareFrames } from "../internal/staged-motion/prepareFrames";

/** Follow frames of a motion without reading whole bodies. */
export namespace AutoMovieKinematicsFramePlaying {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /** The frames that are followed. */
    readonly frames: readonly IAutoMovieFrameReference[];

    /**
     * Greatest error of a length, metres, as the staging of the motion states it. The motion does not
     * keep it. A frame that is laid onto a surface needs it to be laid as it was in the staging.
     */
    readonly tolerance: number;
  }

  /** One reading. */
  export interface IRead {
    /** The second. */
    readonly second: number;

    /** From which side a change at this second is read. Absent, from the right. */
    readonly side?: AutoMovieCompilerSide;
  }

  /** One followed frame. */
  export interface IFrame {
    /** Its place and attitude in the world. */
    readonly at: IAutoMovieRigidTransform;

    /** Its velocity in world axes, metres per second and degrees per second. */
    readonly velocity: Required<IAutoMovieStagingVelocity>;
  }

  /**
   * Prepare a reader for some frames of a motion.
   *
   * It takes any frame that a staging can name, and gives each in the order of
   * the request, or `null` while its body does not exist or where it has no place,
   * such as a line that meets nothing or an aim at its own origin. The same frame has the
   * same place here as in the state of the whole body. Only the links above the
   * asked frames are computed, so a camera, a light or a sound that follows one
   * place pays for one chain.
   *
   * A frame that names a moment reads it there, and one outside the motion at the nearest
   * second. A frame with an unknown name is `null` at every second, with an error at the
   * field that states it. A motion does not keep its bases, its manners and what was drawn. So
   * a frame of the base alone is read where the motion has it, and a drawn deviation and a
   * shift by a manner are left out, which is told. All other frames are followed as if they
   * had been asked alone. A motion out of a file is one that `AutoMovieKinematicsMotionChecking`
   * has accepted.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieCompilerReader<IRead, readonly (IFrame | null)[]>, IAutoMovieCompilerReader<IRead, readonly (IFrame | null)[]>> {
    return prepareFrames(props);
  }
}
