import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingValue } from "./IAutoMovieStagingValue";
import type { IAutoMovieStagingVelocity } from "./IAutoMovieStagingVelocity";
import type { IAutoMovieFrameOffset } from "./term/IAutoMovieFrameOffset";
import type { IAutoMovieFrameReference } from "./term/IAutoMovieFrameReference";

/** The state in which a body begins. */
export interface IAutoMovieStagingBodyStart {
  /** The frame that places the body. */
  readonly in: IAutoMovieFrameReference;

  /**
   * A link of the body, or a site on one, that `place` puts there while the body has the
   * values in which it begins, such as the sole on the ground or a wheel on the rail.
   * Absent, the root link.
   */
  readonly frame?: string;

  /** The root link, or `frame`, in that frame. */
  readonly place: IAutoMovieRigidTransform;

  /** Added to the place, for lengths that depend on a body. Absent, nothing. */
  readonly shift?: IAutoMovieFrameOffset.IShift;

  /** Coordinates that differ from the rest values of the rig. */
  readonly values?: readonly IAutoMovieStagingValue[];

  /**
   * Speed of the root link in world axes, metres per second and degrees per
   * second. Absent, that of the frame `in`.
   */
  readonly velocity?: IAutoMovieStagingVelocity;
}
