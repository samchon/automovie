import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelRelation } from "./IAutoMovieModelRelation";

/**
 * Things that stay on the positive side of a plane: rings clear of a backing
 * wall, a hanging shade below a ceiling, or a sliding leaf within the ends of
 * its cabin.
 *
 * The plane lies in the model's frame at rest, square to `normal`, at `offset`
 * metres along the unit normal from the origin: every point of a thing satisfies
 * `dot(unit(normal), point) >= offset + distance`. When `of` names a part, the
 * plane moves rigidly with that part as joints move.
 */
export interface IAutoMovieModelRelationClear<Id extends string = string> {
  readonly type: "clear";

  /**
   * The things that stay on the positive side of the plane.
   *
   * @minItems 1
   */
  readonly things: readonly IAutoMovieModelRelation.Thing<Id>[];

  /**
   * Direction into the clear half-space, in the model's axes at rest. Any
   * finite nonzero length; normalized on use.
   */
  readonly normal: IAutoMovieVector3;

  /**
   * Signed distance of the plane from the model's origin along the unit normal,
   * metres (`dot(unit(normal), point) = offset`). Absent, `0`, a plane through
   * the origin.
   *
   * @default 0
   */
  readonly offset?: number;

  /**
   * Part that the plane moves with as joints move. Its solids move as one.
   * Absent, the plane stays fixed in the model's own frame.
   */
  readonly of?: string;

  /**
   * Least clearance of the things' nearest point into the positive half-space,
   * metres. At zero they may touch the plane.
   *
   * @minimum 0
   * @default 0
   */
  readonly distance?: number;

  /**
   * The poses at which it holds, such as a lid that is shut. A joint that a pose leaves
   * out rests. Absent, it holds over the whole travel of the joints.
   *
   * @minItems 1
   */
  readonly poses?: readonly (readonly IAutoMovieModelRelation.IStand<Id>[])[];
}
