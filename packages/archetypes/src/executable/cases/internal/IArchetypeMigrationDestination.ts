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
}
