import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ITieState } from "./ITieState";
import type { RigTie } from "./RigTie";
import { changingTie } from "./changingTie";
import { slackOf } from "./slackOf";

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
  return rig.couplings.map((coupling, index): ITieState => {
    const tie: RigTie | null = changingTie(coupling);
    if (tie === null) return ALWAYS;
    const { while: conditions = [], engaged = false, oneWay } = tie;
    if (!conditions.every(isMet)) return NEVER;
    const last: ITieState | undefined = before?.[index];
    const held: ITieState | null = last?.engaged ? last : null;
    const slack: number = slackOf(rig, tie, values).value;
    const at: number = held?.at ?? (engaged ? slack : 0);
    if (oneWay === undefined) return { engaged: true, at, caught: null };
    const { sign, pitch } = oneWay;
    const way: number = sign * (slack - at);
    /** The last place behind the slack at which it is caught. */
    const come: number = sign *
      (pitch === 0 ? way : Math.floor(way / pitch + ROUNDING) * pitch);
    const passed: number = held?.caught ?? come;
    return {
      engaged: true,
      at,
      caught: sign > 0 ? Math.max(passed, come) : Math.min(passed, come),
    };
  });

  function isMet(
    { coordinate, least, most, outside }: IAutoMovieResolvedRig.ICondition,
  ): boolean {
    const [value, near]: readonly [number, number] = [
      values[coordinate]!,
      allowance?.[coordinate] ?? 0,
    ];
    const within: boolean = value >= least - near && value <= most + near;
    return within !== (outside === true);
  }
}

const ALWAYS: ITieState = { engaged: true, at: 0, caught: null };
const NEVER: ITieState = { engaged: false, at: 0, caught: null };

/**
 * Dimensionless tooth-pitch rounding slack (`1e-9` share of one pitch, binary64)
 * so a slack lying on an integer pitch boundary is not stepped back by floating-point
 * rounding across any positive pitch scale.
 */
const ROUNDING: number = 1e-9;
