import type { ArchetypeMigrationOwner } from "./ArchetypeMigrationOwner";

/**
 * What a replacement must still offer.
 *
 * It lists its own variants and uses, so that dropping one shows against the
 * inventory.
 */
export interface IArchetypeMigrationDestination {
  /** Its key, as `<owner>:<name>`. */
  readonly target: string;

  /** Issue that builds it. */
  readonly owner: ArchetypeMigrationOwner;

  /** Choices it preserves, named as in the inventory. */
  readonly variants: readonly string[];

  /** Packages and folders outside this one that it must keep serving. */
  readonly uses: readonly string[];

  /**
   * Explicit witnessed equivalents for renamed or superseded baseline variants
   * (for example, a legacy `sizes=specimen` tag replaced by direct optional
   * dimension parameters, or `rail=wood` replaced by `material`).
   */
  readonly variantEquivalents?: Readonly<
    Record<
      string,
      {
        /** Replacement variant token or parameter name offered by the kept call. */
        readonly replacement: string;

        /** Witness explaining why the replacement preserves the baseline variant. */
        readonly witness: string;
      }
    >
  >;

  /**
   * Per-variant contact and control obligations that cannot be satisfied by a
   * different variant's fixture.
   */
  readonly variantObligations?: Readonly<
    Record<
      string,
      {
        readonly contacts?: readonly string[];
        readonly controls?: readonly string[];
      }
    >
  >;
}
