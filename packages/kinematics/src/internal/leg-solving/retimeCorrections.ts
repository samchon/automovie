import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { limitsBelowAdded } from "../frame-adding/limitsBelowAdded";
import { rateCoordinates } from "../frame-adding/rateCoordinates";
import { isRateLimit } from "../schedule-setting/isRateLimit";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";

/**
 * Decide which rate misses require more time before choosing a correction.
 *
 * Keep the actual violations and the indices that refer to them. The clock
 * receives the misses below additions and refinement sees the same bounds.
 * The original answers still describe the played curves for the next check.
 */
export function retimeCorrections(
  timed: ITimed,
  movement: IMovement,
  checked: AutoMovieKinematicsBaseChecking.IChecked,
): ReturnType<typeof limitsBelowAdded> {
  const { violations } = checked;
  if ((movement.corrections.length === 0 && movement.raised.length === 0 && movement.added.parts.length === 0) ||
      !violations.some(isRateLimit))
    return { measured: violations, violations, findings: [] };
  return limitsBelowAdded(timed, movement, violations, rateCoordinates(checked));
}
