import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { activeSupports } from "./activeSupports";
import type { ISupportAt } from "./ISupportAt";

/**
 * Tell how the contacts bear each common mass at one second, with the load that its movement has there.
 *
 * Where one phase follows another both are read, because one pose serves both. Only where the one has
 * all contacts of the other and more, these bear it alone: a body that sits down comes to its seat with a speed
 * that its soles need not hold, and one that rises leaves it so.
 *
 * A mass without a load of its own, as in the air, and one whose contacts cannot be told, as of one
 * without a friction, are left out. The movement of the mass reads the same contacts and tells it.
 */
export function supportsAt(
  timed: Pick<ITimed, "passes" | "staging" | "schedule">,
  { pieces, masses }: Pick<IMovement, "pieces" | "masses">,
  second: number,
): readonly ISupportAt[] {
  const now: readonly IMovement.IMass[] = masses.filter(
    ({ interval: { start, end } }) => start <= second && second <= end,
  );
  return activeSupports(timed, pieces, now, second);
}
