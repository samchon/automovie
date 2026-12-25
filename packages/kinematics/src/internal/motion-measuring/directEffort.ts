import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IGearTie } from "./IGearTie";
import { shareTied } from "./shareTied";

/**
 * The greatest share of their strength that some coordinates need under known loads.
 *
 * @param loads Newtons or newton metres of each coordinate toward greater values.
 */
export function directEffort(
  loads: Float64Array,
  { alone, together, ties }: IWorking,
): number {
  return Math.max(
    together.length > 0 ? shareTied(loads, together, ties) : 0,
    ...alone.map(({ coordinate, raising, lowering }) => {
      const load: number = loads[coordinate]!;
      return load === 0 ? 0 : Math.abs(load) / (load > 0 ? raising : lowering);
    }),
  );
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
