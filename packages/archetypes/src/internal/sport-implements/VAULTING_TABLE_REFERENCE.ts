import type { AutoMovieArchetypeVaultingTable } from "../../models/sport/court/AutoMovieArchetypeVaultingTable";

/**
 * What a vaulting table measures where its author says nothing, metres: how far
 * its top curves down toward the gymnast, and over how much of its length. The
 * apparatus norms were not read, so both are estimated.
 */
export const VAULTING_TABLE_REFERENCE = {
  noseLength: 0.3,
  noseDrop: 0.12,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeVaultingTable.Dimension, number>>
>;
