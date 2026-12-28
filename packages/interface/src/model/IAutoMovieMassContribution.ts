import type { IAutoMovieMassCenter } from "./IAutoMovieMassCenter";
import type { IAutoMovieMassMoments } from "./IAutoMovieMassMoments";

/**
 * Mass statement belonging to one physical contribution: a non-decoration leaf
 * element, an imported or generated body as a whole, or an unowned supplied
 * drawing.
 *
 * Stated decorations have no contribution entry. Known contributions stay
 * readable beside unknown ones; their sum never replaces a missing total.
 */
export interface IAutoMovieMassContribution {
  /** Public owner name preserved through nesting and mirroring. */
  readonly owner: string;

  /** Provenance category of this contribution. */
  readonly source: "element" | "body" | "unowned-drawing";

  /**
   * Identifiers of colliders belonging to this contribution (none, one, or
   * several). Collider count is independent of mass.
   */
  readonly colliders: readonly string[];

  /** Explicit mass state of this contribution alone. */
  readonly mass: IAutoMovieMassContribution.Mass;

  /** Center of mass of this contribution in the owning frame, metres. */
  readonly center: IAutoMovieMassCenter;

  /** Inertia tensor about {@link center} in the owning frame, kg m². */
  readonly moments: IAutoMovieMassMoments;
}

export namespace IAutoMovieMassContribution {
  /** Known positive mass, known zero mass, or unknown mass for one contribution. */
  export type Mass =
    | {
        readonly type: "known";

        /**
         * Contribution mass in kilograms.
         *
         * @exclusiveMinimum 0
         */
        readonly kg: number;
      }
    | {
        readonly type: "weightless";
        readonly kg: 0;
      }
    | {
        readonly type: "unknown";
      };
}
