import type { IAutoMovieStagingApproach } from "../goal/IAutoMovieStagingApproach";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";

/** How a relation begins or ends. */
export interface IAutoMovieStagingRelationEdge {
  /**
   * Seconds inside the interval over which a remaining difference of place and
   * speed runs out, without a jump in either.
   *
   * @minimum 0
   */
  readonly over: IAutoMovieStagingNumber;

  /**
   * Distance from the surface that the free frame keeps just outside the
   * interval, along the normal of `a`, before it turns to its own way. Absent,
   * it leaves and arrives along the freedom that the relation has.
   *
   * @minimum 0
   */
  readonly clear?: IAutoMovieStagingNumber;

  /**
   * Speed with which the frames meet or part along the normal of `a`, metres
   * per second. Absent, 0. Any other speed is an impact with a momentum that
   * both bodies answer. A negative one is read as 0, with a finding.
   */
  readonly speed?: IAutoMovieStagingNumber;

  /**
   * Greatest error of that speed, metres per second. Required with `speed`.
   *
   * @exclusiveMinimum 0
   */
  readonly speedTolerance?: IAutoMovieStagingNumber;

  /**
   * Coordinates that stand firm at that impact, so that more of the body's mass is
   * behind it. Absent, every coordinate gives way.
   */
  readonly stiff?: readonly IAutoMovieCoordinateReference[];

  /**
   * How the free end comes to the relation. Only at its begin; at its end it is not
   * read, with a finding. Absent, as for a goal without one.
   */
  readonly approach?: IAutoMovieStagingApproach;
}
