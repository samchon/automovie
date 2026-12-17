import { localProductArchetypeMassArithmetic } from "./localProductArchetypeMassArithmetic";

/**
 * An explicit share replaces density; otherwise a positive density scales the
 * representable solid volume.
 */
export function weightOfMass(
  id: string,
  volume: number,
  density: Readonly<Record<string, number>>,
  shares: Readonly<Record<string, number>>,
): number {
  const fixed: number | undefined = Object.hasOwn(shares, id)
    ? shares[id]
    : undefined;
  const relative: number = Object.hasOwn(density, id) ? (density[id] ?? 1) : 1;
  if (fixed === undefined && relative <= 0)
    throw new Error(`Part ${id} needs positive relative density`);
  const result: number | null =
    fixed ?? localProductArchetypeMassArithmetic(volume, relative);
  if (result === null || result < 0)
    throw new Error(
      `Part ${id} needs a representable finite ${fixed === undefined ? "positive local volume-density product" : "nonnegative authored mass weight"}`,
    );
  return result;
}
