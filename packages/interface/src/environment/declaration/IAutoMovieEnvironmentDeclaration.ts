import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieEnvironmentLightSet } from "../IAutoMovieEnvironmentLightSet";
import type { IAutoMovieEnvironmentEntry } from "./IAutoMovieEnvironmentEntry";

/**
 * Everything an author states about one place, as plain data. The environment
 * compiler computes frames, walls, floors, ground, models and anchors from it.
 *
 * Lengths are metres, angles are degrees, `+Y` is up, and a plan is seen on the
 * `XZ` plane. Each identifier is one literal segment, even with slashes.
 *
 * @todo Waits for the compiler to read a scene's surroundings from one root
 *   that lists placed models and surfaces. Then that one root replaces this
 *   type.
 */
export interface IAutoMovieEnvironmentDeclaration extends IAutoMovieCompilerNode {
  readonly type: "environment";

  /**
   * Seed of the noise and planting.
   *
   * Without one, whatever is drawn at random is left out with a finding. The compiler derives streams from entry identities in their owner scopes.
   */
  seed?: number;

  /** World frame of the environment; the identity when absent. */
  frame?: IAutoMovieRigidTransform;

  /**
   * What the place holds, in the order the result lists it. The order states
   * nothing about dependency: an entry can stand on a later one.
   */
  entries: readonly IAutoMovieEnvironmentEntry[];

  /** Omitted or empty means there are no named light selections. */
  readonly lightSets?: readonly IAutoMovieEnvironmentDeclaration.ILightSet[];
}

export namespace IAutoMovieEnvironmentDeclaration {
  /** A light set selects placed emitters without duplicating their definitions. */
  export interface ILightSet extends IAutoMovieCompilerNode {
    /** Distinct entry ids in display order. Empty selects only image lighting. */
    readonly entries: readonly string[];
    /** Null disables image lighting and background. */
    readonly image: IAutoMovieEnvironmentLightSet.IImage | null;
  }
}
