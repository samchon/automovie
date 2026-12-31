import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IGearTie } from "./IGearTie";
import type { prepareTransfers } from "./prepareTransfers";
import { shareTied } from "./shareTied";

/**
 * The greatest share of their strength that some coordinates need under known loads.
 *
 * @param loads Newtons or newton metres of each coordinate toward greater values.
 * @returns `null` when the share of those that bear together cannot be told, as {@link shareTied} says.
 */
export function directEffort(
  loads: Float64Array,
  { alone, together, ties }: IWorking,
  transfers?: ReturnType<typeof prepareTransfers>,
): number | null {
  const shared: number | null = together.length > 0
    ? shareTied(loads, together, ties, transfers)
    : 0;
  if (shared === null) return null;
  let share: number = shared;
  for (const { coordinate, raising, lowering } of alone) {
    const load = loads[coordinate]!;
    if (load !== 0)
      share = Math.max(share, Math.abs(load) / (load > 0 ? raising : lowering));
  }
  return share;
}

/** What the asked coordinates can give. */
interface IWorking {
  /** Those that bear their own load alone. */
  readonly alone: readonly ICoordinateStrength[];

  /** The others, with all that couplings tie to them. They bear their loads together. */
  readonly together: readonly ICoordinateStrength[];

  /** What the couplings pass on. */
  readonly ties: readonly IGearTie[];
}
