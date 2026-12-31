import type { IAutoMovieCompilerNode } from "../../compiler";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMoviePartSpace } from "../../part-model/IAutoMoviePartSpace";
import type { IAutoMovieEnvironmentLightSet } from "../IAutoMovieEnvironmentLightSet";
import type { IAutoMovieEnvironmentControlLimit } from "./IAutoMovieEnvironmentControlLimit";
import type { IAutoMovieEnvironmentCoupling } from "./IAutoMovieEnvironmentCoupling";
import type { IAutoMovieEnvironmentEntry } from "./IAutoMovieEnvironmentEntry";
import type { IAutoMovieEnvironmentHostOpening } from "./IAutoMovieEnvironmentHostOpening";
import type { IAutoMovieEnvironmentSight } from "./IAutoMovieEnvironmentSight";
import type { IAutoMovieEnvironmentSpaceLink } from "./IAutoMovieEnvironmentSpaceLink";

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

  /**
   * Discrete state axes declared by this environment, each mapping an axis name
   * to its admitted state values. Holds no time; staging changes switch states
   * at solved instants. Absent, no discrete axes are declared.
   */
  readonly axes?: Readonly<Record<string, readonly [string, ...string[]]>>;

  /**
   * Bearing of true north in this environment's frame, degrees clockwise from
   * `+Z` toward `+X`. Absent, north is unspecified.
   */
  readonly northBearingDeg?: number;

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

  /** Concurrency limits bounding which placed controls may be active together; none when absent. */
  readonly controlLimits?: readonly IAutoMovieEnvironmentControlLimit[];

  /** Demanded sight relations between anchors or regions of this environment; none when absent. */
  readonly sights?: readonly IAutoMovieEnvironmentSight[];

  /** Generalized host openings cut through bounding solid matter; none when absent. */
  readonly openings?: readonly IAutoMovieEnvironmentHostOpening[];

  /** Explicit traversal links joining anchors or ports across spaces; none when absent. */
  readonly links?: readonly IAutoMovieEnvironmentSpaceLink[];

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
