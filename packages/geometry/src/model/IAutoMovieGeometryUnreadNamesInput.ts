import type { IAutoMoviePartUse } from "@automovie/interface";

/**
 * Pure geometry input for finding unread controls, unread active sizes and unreached
 * non-passive joints in an authored part-model tree.
 *
 * Inspects the raw authored root occurrence before binding discards draw metadata,
 * resolving active choices, variants and `when` guards without mutating the declaration
 * or retaining cross-request caches.
 */
export interface IAutoMovieGeometryUnreadNamesInput {
  /** Stable identifier of the root part model. */
  readonly id: string;

  /** Raw authored root part occurrence inspected before binding strips draw metadata. */
  readonly root: IAutoMoviePartUse;

  /**
   * Optional resolver for `"part-model"` references returning raw root occurrences.
   *
   * Returns `null` when the referenced declaration is absent.
   *
   * ## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
   *
   * Caller-supplied reference resolver callback on `IAutoMovieGeometryUnreadNamesInput` consumed by `findUnreadNames` (`src/internal/part-model/findUnreadNames.ts`), keeping declaration storage outside Geometry without subject rules. Unverified on green CI (run 52459461403 red overall). Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
   *
   * Consumer: `findUnreadNames`.
   * - Demand, early exits | used | Invoked only for active `"part-model"` references reached during unread-name traversal.
   * - Staging, independent groups, shared results, cancellation, declared motion, closed forms, solving, simulation, representation, simplify, approximation, final errors, reuse, count, instancing, GPU | inapplicable | Caller callback verified through `findUnreadNames.test.ts`; engine CI run 52459461403 was red overall.
   *
   * - satisfied: false
   *
   * ## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
   *
   * Stateless caller callback with no Geometry cache. Unverified on green CI. Owner: Geometry implementation. Repair: verify on green CI.
   *
   * - satisfied: false
   */
  readonly resolve?: (id: string) => IAutoMoviePartUse | null;

  /** Optional explicit named quantity overrides at the root in their declared units. */
  readonly values?: Readonly<Record<string, number>>;

  /** Optional unit names for {@link values} entries (such as `"m"`, `"deg"`, `"kg"`). */
  readonly units?: Readonly<Record<string, string>>;

  /** Optional explicit option selections for discrete choices at the root, keyed by axis name. */
  readonly choices?: Readonly<Record<string, string>>;

  /** Optional explicit deterministic seed overriding the root stream. */
  readonly seed?: number;
}
