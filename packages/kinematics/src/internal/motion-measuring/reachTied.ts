import type { IGearTie } from "./IGearTie";
import { prepareTied } from "./prepareTied";

/**
 * List some coordinates with all those that share their loads through couplings.
 *
 * @param bears Whether something holds a coordinate that is no strength of its own. A load ends there.
 */
export function reachTied(
  ties: readonly Pick<IGearTie, "coordinates">[],
  from: readonly number[],
  bears: (coordinate: number) => boolean,
): readonly number[] {
  return prepareTied(ties, bears)(from);
}
