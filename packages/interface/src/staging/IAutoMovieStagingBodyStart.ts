import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingValue } from "./IAutoMovieStagingValue";
import type { IAutoMovieStagingVelocity } from "./IAutoMovieStagingVelocity";
import type { IAutoMovieFrameReference } from "./term/IAutoMovieFrameReference";

/** The state in which a body begins. */
export interface IAutoMovieStagingBodyStart {
  /** The frame that places the root link. */
  readonly in: IAutoMovieFrameReference;

  /** The root link in that frame. */
  readonly place: IAutoMovieRigidTransform;

  /** Coordinates that differ from the rest values of the rig. */
  readonly values?: readonly IAutoMovieStagingValue[];

  /**
   * Speed of the root link in world axes, metres per second and degrees per
   * second. Absent, that of the frame `in`.
   */
  readonly velocity?: IAutoMovieStagingVelocity;
}
