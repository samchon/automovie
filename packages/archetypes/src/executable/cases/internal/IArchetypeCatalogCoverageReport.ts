import type { IArchetypeCatalogFinding } from "./IArchetypeCatalogFinding";

/** How far the inventory and its destinations cover what the package publishes. */
export interface IArchetypeCatalogCoverageReport {
  /** Calls published since the baseline, recorded or not. */
  readonly added: readonly string[];

  /** Calls of the baseline that the package no longer publishes. */
  readonly removed: readonly string[];

  /** Disagreements, by kind, subject and detail. Empty when all of them agree. */
  readonly findings: readonly IArchetypeCatalogFinding[];
}
