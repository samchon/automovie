import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieFrameReference,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
  IAutoMovieStagingVelocity,
} from "@automovie/interface";

/** Follow frames of a motion without reading whole bodies. */
export namespace AutoMovieKinematicsFramePlaying {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: IAutoMovieStagedMotion;

    /** The frames that are followed. */
    readonly frames: readonly IAutoMovieFrameReference[];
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
   * A frame that names a moment reads it there. An unknown name is refused with the
   * field that states it. So is a frame where only a base would have it, because a
   * motion does not keep its bases.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieCompilerReader<IRead, readonly (IFrame | null)[]>> {
    // @todo Resolve the frames against the motion, keep the curves and links
    // above them and evaluate these alone. Film, light, sound and events follow
    // places of bodies through it.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsFramePlaying.prepare", props);
  }
}
