import type { IHolds as IHumanArmSeedHolds } from "../../clearance/human-arm-seed/IHolds";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../../human-arm-trajectory-model/prepareInner";
import { HUMAN_ARM_COORDINATE_RATES } from "../HUMAN_ARM_COORDINATE_RATES";
import { prepareHumanArmKnotSpan } from "../prepareHumanArmKnotSpan";
import type { IIterate as IHumanArmOptimiserIterate } from "./IIterate";
import type { IRange as IHumanArmOptimiserRange } from "./IRange";
import type { IVariable as IHumanArmOptimiserVariable } from "./IVariable";

/**
 * Each variable's hard range as a step from the iterate, the variable laid
 * out as `HumanArmTrajectoryModel.stepped` reads it: a boxed coordinate's
 * bounds less its value, the chart's two unbounded (its disc is met by the
 * projection after the step).
 */
export function prepareRangesOf(
  c: IHumanArmTrajectoryModelContext,
  knotted: boolean,
  pinned?: IHumanArmSeedHolds,
): (it: IHumanArmOptimiserIterate, n: number) => IHumanArmOptimiserRange[] {
  const stride: number = knotted ? 3 * c.width : c.width;
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(c);
  // A knot's velocity and acceleration are the subproblem's variables in
  // its own time scale (`prepareHumanArmKnotSpan`), in the
  // positions' units.
  const span: ReturnType<typeof prepareHumanArmKnotSpan> =
    prepareHumanArmKnotSpan(c.times);
  const variables: readonly IHumanArmOptimiserVariable[] = c.times.flatMap(
    (_: number, k: number): IHumanArmOptimiserVariable[] =>
      inner(k)
        ? c.free.flatMap((free: readonly number[], a: number): IHumanArmOptimiserVariable[] =>
            free.map(
              (d: number, f: number): IHumanArmOptimiserVariable => ({
                base: (k - 1) * stride + c.offset[a]! + f,
                a,
                k,
                d,
                bound: c.bounds[a]![d] ?? null,
                // Hold this arm's position only while it has a site of its own.
                fixed:
                  pinned?.[k] !== undefined && c.sites[a]![k] !== undefined,
                span: span(k),
                rate: HUMAN_ARM_COORDINATE_RATES[d] ?? Infinity,
              }),
            ),
          )
        : [],
  );
  return (it: IHumanArmOptimiserIterate, n: number): IHumanArmOptimiserRange[] => {
    const out: IHumanArmOptimiserRange[] = Array.from(
      { length: n },
      (): IHumanArmOptimiserRange => ({
        low: -Infinity,
        high: Infinity,
        scale: 1,
      }),
    );
    for (const variable of variables) {
      const { base, a, k, d, bound, fixed, rate }: IHumanArmOptimiserVariable = variable;
      if (bound !== null) {
        const value: number = it.x[a]![k]![d]!;
        out[base] = { low: bound[0] - value, high: bound[1] - value, scale: 1 };
      }
      if (fixed) out[base] = { low: 0, high: 0, scale: 1 };
      if (!knotted || it.rates === undefined) continue;
      // The velocity within the coordinate's own rate, the limit the
      // retiming holds it to (`HUMAN_ARM_COORDINATE_RATES`, TOPP-RA's
      // first-order constraint); the acceleration, which the retiming
      // leaves unbounded, only within the trust box.
      const v: number = it.rates.velocities[a]![k]![d]!;
      // An iterate the solver's own tolerance left just past the limit keeps
      // the step of no change in its range.
      out[base + c.width] = {
        low: Math.min(0, (-rate - v) * variable.span),
        high: Math.max(0, (rate - v) * variable.span),
        scale: 1,
      };
      out[base + 2 * c.width] = {
        low: -Infinity,
        high: Infinity,
        scale: 1,
      };
    }
    return out;
  };
}
