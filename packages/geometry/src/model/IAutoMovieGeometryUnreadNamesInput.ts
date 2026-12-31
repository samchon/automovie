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
   * Returns `null` when the referenced declaration is absent. What such a reference reads is
   * unknown, so the names passed to it count as read. Without a resolver this holds for every
   * reference.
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
