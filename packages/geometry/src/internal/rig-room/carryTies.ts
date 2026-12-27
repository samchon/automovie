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
  const { couplings } = rig;
  const count: number = couplings.length;
  const out: ITieState[] = new Array<ITieState>(count);
  for (let index: number = 0; index < count; ++index) {
    const tie: RigTie | null = changingTie(couplings[index]!);
    if (tie === null) {
      out[index] = ALWAYS;
      continue;
    }
    const conditions = tie.while;
    if (conditions !== undefined) {
      let met: boolean = true;
      for (let c: number = 0; c < conditions.length; ++c) {
        const { coordinate, least, most, outside } = conditions[c]!;
        const value: number = values[coordinate]!;
        const near: number = allowance !== null
          ? (allowance[coordinate] ?? 0)
          : 0;
        const within: boolean = value >= least - near && value <= most + near;
        if (within === (outside === true)) {
          met = false;
          break;
        }
      }
      if (!met) {
        out[index] = NEVER;
        continue;
      }
    }
    const last: ITieState | undefined = before?.[index];
    const held: ITieState | null = last?.engaged ? last : null;
    const slack: number = slackOf(rig, tie, values).value;
    const at: number = held?.at ?? (tie.engaged === true ? slack : 0);
    const { oneWay } = tie;
    if (oneWay === undefined) {
      out[index] = { engaged: true, at, caught: null };
      continue;
    }
    const { sign, pitch } = oneWay;
    const way: number = sign * (slack - at);
    /** The last place behind the slack at which it is caught. */
    const come: number =
      sign * (pitch === 0 ? way : Math.floor(way / pitch + ROUNDING) * pitch);
    const passed: number = held?.caught ?? come;
    out[index] = {
      engaged: true,
      at,
      caught: sign > 0 ? Math.max(passed, come) : Math.min(passed, come),
    };
  }
  return out;
}

const ALWAYS: ITieState = { engaged: true, at: 0, caught: null };
const NEVER: ITieState = { engaged: false, at: 0, caught: null };

/**
 * Dimensionless tooth-pitch rounding slack (`1e-9` share of one pitch, binary64)
 * so a slack lying on an integer pitch boundary is not stepped back by floating-point
 * rounding across any positive pitch scale.
 */
const ROUNDING: number = 1e-9;
