import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

import type { IHingedChainPosed } from "./IHingedChainPosed";
import type { IProximalAngles } from "./IProximalAngles";
import type { IFreeHingedChain } from "./IFreeHingedChain";
import type { IHingeCharts } from "./IHingeCharts";
import { prepareHingeCharts } from "./prepareHingeCharts";
import type { IFreeEffectorReader } from "./IFreeEffectorReader";
import { prepareFreeEffector } from "./prepareFreeEffector";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { branchOf } from "./branchOf";
import type { IProximal } from "./IProximal";
import type { IFreeEffector } from "./IFreeEffector";

/**
 * Prepare `IHingedChainPlacer.free` of a prepared source.
 */
export function prepareHingedChainFree(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IPrepareHingedChainSourceSource,
  posedAt: IHingedChainPosed,
  proximal: IProximalAngles,
): IFreeHingedChain {
  const upperCharts: IHingeCharts = prepareHingeCharts(
    source.chain.upper,
    prepared.upperBasis,
    source.restFrames?.[source.chain.upper],
  );
  const readEffector: IFreeEffectorReader | null = prepareFreeEffector(
    source,
    prepared,
  );
  return (
    at: IPrepareHingedChainSourcePrepared,
    swivel: number,
    branch: number,
  ): AutoMovieEngineMotionKinematics.IHingedChainFreeFit => {
    const posed: AutoMovieEngineHingedArmSwivel.IPoseResult = posedAt(at).pose(
      at.branches[branchOf(at, branch)]!.theta,
    )(swivel);
    const { upper, lower }: IProximal = proximal(posed);
    const effector: IFreeEffector | null =
      readEffector === null ? null : readEffector(posed);
    return {
      upper,
      lower,
      effector: effector?.pose ?? null,
      charts: {
        upper: upperCharts(posed.upper),
        effector: effector?.charts ?? null,
      },
    };
  };
}
