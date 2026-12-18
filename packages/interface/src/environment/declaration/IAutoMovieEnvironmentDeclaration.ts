import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieEnvironmentEntry } from "./IAutoMovieEnvironmentEntry";

/**
 * Everything an author states about one place, as plain data. The environment
 * compiler computes frames, walls, floors, ground, models and anchors from it.
 *
 * Lengths are metres, angles are degrees, `+Y` is up, and a plan is seen on the
 * `XZ` plane. Ids carry no slash, because a slash joins them into anchor names:
 * `house/ground/kitchen` is the anchor `ground/kitchen` of the entry `house`.
 */
export interface IAutoMovieEnvironmentDeclaration {
  /** Id that prefixes every published name. It alone may be a path with slashes. */
  id: string;

  /**
   * Seed of the noise and planting; 0 when absent. Every entry draws its own
   * stream from its name, so an edit to one entry changes no other.
   */
  seed?: number;

  /** World frame of the environment; the identity when absent. */
  frame?: IAutoMovieRigidTransform;

  /**
   * What the place holds, in the order the result lists it. The order states
   * nothing about dependency: an entry can stand on a later one.
   */
  entries: readonly IAutoMovieEnvironmentEntry[];
}
