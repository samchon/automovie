import type { prepareReadHumanJacobian } from "../arm-trajectory/kinematics/prepareReadHumanJacobian";
import { HUMAN_BODY_FIT_MM } from "./HUMAN_BODY_FIT_MM";
import { HUMAN_BODY_FIT_PRICE } from "./HUMAN_BODY_FIT_PRICE";
import type { IHumanBodyFitMeritEvaluation } from "./IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import type { prepareHumanFitPairRow } from "./pairs/prepareHumanFitPairRow";
import type { prepareHumanBodyFitRows } from "./prepareHumanBodyFitRows";
import type { prepareHumanBodyFitRowsLow } from "./prepareHumanBodyFitRowsLow";

/**
 * Differentiate simultaneous support tasks at one accepted pose.
 *
 * Pinocchio b4a22836, getFrameJacobian. The same resolved bones yield all
 * point, direction and clearance velocities. Only active inequality rows
 * move. Each floor witness keeps its slot when the lowest witness changes.
 *
 * @param n The number of body variables.
 * @param jacobian The body's fixed axes and joint limits.
 * @param low A collider witness's vertical velocity.
 * @param pairs The ordered closest-pair derivatives.
 * @returns The derivative of an accepted support reading, in metres and
 * radians per solved unit, for the current target set.
 */
export function prepareSupportJacobian(
  n: number,
  jacobian: ReturnType<typeof prepareReadHumanJacobian>,
  low: ReturnType<typeof prepareHumanBodyFitRowsLow>,
  pairs: readonly ReturnType<typeof prepareHumanFitPairRow>[],
): (
  evaluation: IHumanBodyFitMeritEvaluation,
  rows: ReturnType<typeof prepareHumanBodyFitRows>,
  active?: readonly number[],
  witnesses?: readonly number[],
  activeGaps?: readonly number[],
) => number[][] {
  const zeroFull: number[] = new Array<number>(n).fill(0);
  function unscale(
    row: readonly number[],
    active?: readonly number[],
  ): number[] {
    if (active === undefined)
      return row.map((slope: number): number => slope / HUMAN_BODY_FIT_MM);
    const out: number[] = new Array<number>(active.length);
    for (let k: number = 0; k < active.length; ++k)
      out[k] = row[active[k]!]! / HUMAN_BODY_FIT_MM;
    return out;
  }
  return (
    evaluation: IHumanBodyFitMeritEvaluation,
    rows: ReturnType<typeof prepareHumanBodyFitRows>,
    active?: readonly number[],
    witnesses?: readonly number[],
    activeGaps?: readonly number[],
  ): number[][] => {
    const zero: number[] =
      active === undefined
        ? zeroFull
        : new Array<number>(active.length).fill(0);
    const { r: at, touching, gaps }: IHumanBodyFitMeritEvaluation = evaluation;
    const { balance: _balance, ...withoutBalance } = at;
    const step: Pick<IHumanBodyFitRowsStep, "at" | "motions" | "touching" | "price"> = {
      // The support polygon can change its vertex count during a trial.
      // Keep it as an admission constraint. The general solver owns any
      // correction if this projection cannot also maintain balance.
      at: withoutBalance,
      motions: jacobian.read(at.written, at.bones).motions,
      price: HUMAN_BODY_FIT_PRICE,
      touching: [],
    };
    const result: number[][] = [];
    for (const { row } of rows(step)) result.push(unscale(row.coef, active));
    if (activeGaps !== undefined) {
      for (let k: number = 0; k < activeGaps.length; ++k) {
        const g: number = activeGaps[k]!;
        result.push(unscale(pairs[g]!(step, gaps[g]!).row.coef, active));
      }
    } else {
      for (const [i, gap] of gaps.entries())
        result.push(gap.distance < 0 ? unscale(pairs[i]!(step, gap).row.coef, active) : zero);
    }
    if (witnesses !== undefined) {
      for (let k: number = 0; k < witnesses.length; ++k) {
        const c: number = witnesses[k]!;
        result.push(
          active === undefined
            ? unscale(low(step, c), undefined)
            : low(step, c, active),
        );
      }
      return result;
    }
    const offset: number = result.length;
    for (let i: number = 0; i < at.heights.length; ++i)
      result.push(
        at.heights[i]! < 0
          ? active === undefined
            ? unscale(low(step, i), undefined)
            : low(step, i, active)
          : zero,
      );
    for (const i of touching)
      if (result[offset + i] === zero)
        result[offset + i] =
          active === undefined
            ? unscale(low(step, i), undefined)
            : low(step, i, active);
    return result;
  };
}
