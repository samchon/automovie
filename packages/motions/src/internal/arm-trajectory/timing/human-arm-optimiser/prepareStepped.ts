import type { IHolds as IHumanArmSeedHolds } from "../../clearance/human-arm-seed/IHolds";
import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../../human-arm-trajectory-model/prepareInner";
import { prepareHumanArmTrajectoryStep } from "../../solver/prepareHumanArmTrajectoryStep";
import type { IIterate as IHumanArmOptimiserIterate } from "./IIterate";
import type { IKnots } from "./IKnots";

/**
 * An iterate moved by a subproblem's solution: the positions by
 * `HumanArmTrajectoryModel.stepped`, the knots' velocities and accelerations
 * by their own steps, projected where a knot lies on a bound
 * (`HumanArmTrajectoryRateProjection`).
 */
export function prepareStepped(
  c: IHumanArmTrajectoryModelContext,
  knots: IKnots | undefined,
  pinned?: IHumanArmSeedHolds,
): (
  it: IHumanArmOptimiserIterate,
  solved: Float64Array,
) => IHumanArmOptimiserIterate {
  const stepped: ReturnType<typeof prepareHumanArmTrajectoryStep> =
    prepareHumanArmTrajectoryStep(c, pinned);
  if (knots === undefined)
    return (
      it: IHumanArmOptimiserIterate,
      solved: Float64Array,
    ): IHumanArmOptimiserIterate =>
      ({ x: stepped(it.x, solved) });
  const width: number = c.width;
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(c);
  const { span, project }: IKnots = knots;
  return (
    it: IHumanArmOptimiserIterate,
    solved: Float64Array,
  ): IHumanArmOptimiserIterate => {
    if (it.rates === undefined) return { x: stepped(it.x, solved) };
    // A knot's values moved by its own steps, one block of its variables a
    // scale of the knot's time.
    function moved(
      values: readonly number[],
      a: number,
      k: number,
      block: number,
      scale: number,
    ): number[] {
      const out: number[] = [...values];
      if (inner(k))
        c.free[a]!.forEach((d: number, f: number): void => {
          out[d] =
            out[d]! +
            solved[(k - 1) * 3 * width + c.offset[a]! + f + block * width]! /
              scale;
        });
      return out;
    }
    const velocities: number[][][] = it.rates.velocities.map(
      (arm: number[][], a: number): number[][] =>
        arm.map((v: number[], k: number): number[] =>
          moved(v, a, k, 1, span(k)),
        ),
    );
    const accelerations: number[][][] = it.rates.accelerations.map(
      (arm: number[][], a: number): number[][] =>
        arm.map((v: number[], k: number): number[] =>
          moved(v, a, k, 2, span(k) * span(k)),
        ),
    );
    const x: number[][][] = stepped(it.x, solved, 3);
    return {
      x,
      rates: project(x, {
        velocities,
        accelerations,
      }),
    };
  };
}
