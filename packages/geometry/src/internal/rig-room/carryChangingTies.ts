import type { ITieState } from "./ITieState";
import type { RigTie } from "./RigTie";
import { tieMargin } from "./tieMargin";

/**
 * Give what each tie remembers at an instant, as `carryTies` does, from ties that `changingTie` gave.
 *
 * @param slackAt The slack of a tie at the instant. It is asked once for each tie that binds.
 */
export function carryChangingTies(
  ties: readonly (RigTie | null)[],
  before: readonly ITieState[] | null,
  values: ArrayLike<number>,
  allowance: ArrayLike<number> | null,
  slackAt: (tie: RigTie, index: number) => number,
): readonly ITieState[] {
  return ties.map((tie, index): ITieState => {
    if (tie === null) return ALWAYS;
    if (tieMargin(tie, values, allowance) < 0) return NEVER;
    const last: ITieState | undefined = before?.[index];
    const held: ITieState | null = last?.engaged ? last : null;
    const slack: number = slackAt(tie, index);
    const at: number = held?.at ?? (tie.engaged === true ? slack : 0);
    const { oneWay } = tie;
    if (oneWay === undefined) return { engaged: true, at, caught: null };
    const { sign, pitch } = oneWay;
    const way: number = sign * (slack - at);
    /** The last place behind the slack at which it is caught. */
    const come: number =
      sign * (pitch === 0 ? way : Math.floor(way / pitch + ROUNDING) * pitch);
    const passed: number = held?.caught ?? come;
    return {
      engaged: true,
      at,
      caught: sign > 0 ? Math.max(passed, come) : Math.min(passed, come),
    };
  });
}

const ALWAYS: ITieState = { engaged: true, at: 0, caught: null };
const NEVER: ITieState = { engaged: false, at: 0, caught: null };

/**
 * Dimensionless tooth-pitch rounding slack (`1e-9` share of one pitch, binary64)
 * so a slack lying on an integer pitch boundary is not stepped back by floating-point
 * rounding across any positive pitch scale.
 */
const ROUNDING: number = 1e-9;
