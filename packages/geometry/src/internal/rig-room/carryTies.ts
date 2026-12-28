import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ITieState } from "./ITieState";
import { carryChangingTies } from "./carryChangingTies";
import { changingTie } from "./changingTie";
import { slackValue } from "./slackValue";

/**
 * Give what each coupling remembers at an instant from what it remembered before.
 *
 * It is right as long as nothing engages, lets go or turns back between both instants, so
 * whoever goes over a movement asks at each of these seconds. A coupling that states no
 * condition, no begin and no one way always binds, and its state never changes.
 *
 * @param before The states at the instant before in the order of the couplings, or `null` at the
 *   first one, where whatever is met engages.
 * @param allowance By how much each coordinate may miss a range and still count as in it.
 *   Absent, by nothing.
 * @reference Pfeiffer & Glocker (1996), "Multibody Dynamics with Unilateral
 *   Contacts", §2 (piecewise-active unilateral kinematic constraints and ratchet
 *   latch state transitions).
 */
export function carryTies(
  rig: IAutoMovieResolvedRig,
  before: readonly ITieState[] | null,
  values: ArrayLike<number>,
  allowance: ArrayLike<number> | null = null,
): readonly ITieState[] {
  return carryChangingTies(
    rig.couplings.map(changingTie),
    before,
    values,
    allowance,
    (tie) => slackValue(rig, tie, values),
  );
}
