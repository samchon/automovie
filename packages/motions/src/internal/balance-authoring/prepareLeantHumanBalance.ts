import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBalanceAppliedForce } from "./IHumanBalanceAppliedForce";
import { prepareHumanBalanceForces } from "./prepareHumanBalanceForces";
import { readHumanBalanceFeetCentre } from "./readHumanBalanceFeetCentre";

/**
 * How far the body's centre moves off its ankles so its weight's moment meets a
 * force's at a second, world metres.
 */
export function prepareLeantHumanBalance(
  context: IAutoMovieMotionHumanActionContext,
  force: IAutoMovieMotionHumanBalance.IForce,
  stance: (t: number) => IAutoMovieMotionHumanPosture,
): (t: number) => IAutoMovieVector3 {
  const weight: number =
    context.body.massModel.mass * AutoMovieEngineGravity.STANDARD;
  const forces: (t: number) => IHumanBalanceAppliedForce[] = prepareHumanBalanceForces(
    context,
    force,
    stance,
  );
  return (t: number): IAutoMovieVector3 => {
    const posture: IAutoMovieMotionHumanPosture = stance(t);
    const base: IAutoMovieVector3 = readHumanBalanceFeetCentre(posture);
    const moment: IAutoMovieVector3 = forces(t).reduce(
      (sum: IAutoMovieVector3, applied: IHumanBalanceAppliedForce): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.cross(
            AutoMovieEngineVector3.subtract(applied.at, base),
            applied.force,
          ),
        ),
      { x: 0, y: 0, z: 0 },
    );
    return { x: moment.z / weight, y: 0, z: -moment.x / weight };
  };
}
