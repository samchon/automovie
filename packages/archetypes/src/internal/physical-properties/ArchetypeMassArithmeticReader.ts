import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";

/**
 * The exact binary64 reader every exceptional calculation shares.
 */
export type ArchetypeMassArithmeticReader = (
  value: number,
) => IArchetypeMassArithmeticDyadic;
