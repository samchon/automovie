import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePartSpace } from "../../part-model/IAutoMoviePartSpace";
import type { IAutoMovieEnvironmentLightSet } from "../IAutoMovieEnvironmentLightSet";
import type { IAutoMovieEnvironmentCoupling } from "./IAutoMovieEnvironmentCoupling";
import type { IAutoMovieEnvironmentEntry } from "./IAutoMovieEnvironmentEntry";

/**
 * Everything an author states about one place, as plain data. The environment
 * compiler computes frames, walls, floors, ground, models and anchors from it.
 *
 * Lengths are metres, angles are degrees, `+Y` is up, and a plan is seen on the
 * `XZ` plane. Each identifier is one literal segment, even with slashes.
 */
export interface IAutoMovieEnvironmentDeclaration extends IAutoMovieCompilerNode {
  readonly type: "environment";

  /**
   * Seed of the noise and planting.
   *
   * Without one, whatever is drawn at random is left out with a finding. The compiler derives streams from entry identities in their owner scopes.
   */
  seed?: number;

  /**
   * The option chosen on each axis that the conditions of its entries name, such as the
   * season or the state of a street. Absent, nothing is chosen, and an entry with a
   * condition is left out with a finding.
   */
  readonly choices?: Readonly<Record<string, string>>;

  /** World frame of the environment; the identity when absent. */
  frame?: IAutoMovieRigidTransform;

  /**
   * A reusable space placed in this environment's frame, alongside its entries.
   * Layouts, child spaces, placed parts and opening installations keep their
   * occurrence paths. A matching name alone never replaces an occurrence.
   * Absent, only the environment's own entries are placed.
   */
  readonly space?: IAutoMoviePartSpace;

  /**
   * What the place holds, in the order the result lists it. The order states
   * nothing about dependency: an entry can stand on a later one.
   */
  entries: readonly IAutoMovieEnvironmentEntry[];

  /** Joints of placed things that follow joints of others; none when absent. */
  readonly couplings?: readonly IAutoMovieEnvironmentCoupling[];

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
