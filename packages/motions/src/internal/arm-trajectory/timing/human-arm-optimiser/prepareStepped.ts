import { prepareHumanArmKnotSpan } from "../prepareHumanArmKnotSpan";
import { prepareHumanArmTrajectoryRateProjection } from "../../solver/prepareHumanArmTrajectoryRateProjection";
import { prepareHumanArmTrajectoryStep } from "../../solver/prepareHumanArmTrajectoryStep";

import type { IContext as IHumanArmTrajectoryModelContext } from "../../human-arm-trajectory-model/IContext";
import type { IHolds as IHumanArmSeedHolds } from "../../clearance/human-arm-seed/IHolds";
import type { IIterate as IHumanArmOptimiserIterate } from "./IIterate";
import { prepareInner as humanArmTrajectoryModelPrepareInner } from "../../human-arm-trajectory-model/prepareInner";

/**
 * An iterate moved by a subproblem's solution: the positions by
 * `HumanArmTrajectoryModel.stepped`, the knots' velocities and accelerations
 * by their own steps, projected where a knot lies on a bound
 * (`HumanArmTrajectoryRateProjection`).
 */
export function prepareStepped(
  c: IHumanArmTrajectoryModelContext,
  knotted: boolean,
  pinned?: IHumanArmSeedHolds,
): (it: IHumanArmOptimiserIterate, solved: Float64Array) => IHumanArmOptimiserIterate {
  const width: number = c.width;
  const inner: ReturnType<typeof humanArmTrajectoryModelPrepareInner> =
    humanArmTrajectoryModelPrepareInner(c);
  // The steps are in the knot's own time scale
  // (`prepareHumanArmKnotSpan`).
  const span: ReturnType<typeof prepareHumanArmKnotSpan> =
    prepareHumanArmKnotSpan(c.times);
  const stepped: ReturnType<typeof prepareHumanArmTrajectoryStep> =
    prepareHumanArmTrajectoryStep(c, pinned);
  const projection: ReturnType<
    typeof prepareHumanArmTrajectoryRateProjection
  > = prepareHumanArmTrajectoryRateProjection(c);
  return (it: IHumanArmOptimiserIterate, solved: Float64Array): IHumanArmOptimiserIterate => {
    if (!knotted || it.rates === undefined)
      return { x: stepped(it.x, solved) };
    const count: number = solved.length / (3 * width);
    const positions: Float64Array = new Float64Array(count * width);
    for (let k: number = 0; k < count; ++k)
      for (let o: number = 0; o < width; ++o)
        positions[k * width + o] = solved[k * 3 * width + o]!;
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
    const x: number[][][] = stepped(it.x, positions);
    return {
      x,
      rates: projection(x, {
        velocities,
        accelerations,
      }),
    };
  };
}
