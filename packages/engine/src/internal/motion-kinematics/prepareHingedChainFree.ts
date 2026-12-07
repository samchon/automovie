import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";

import type { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import type { IFreeEffector } from "./IFreeEffector";
import type { IFreeEffectorReader } from "./IFreeEffectorReader";
import type { IFreeHingedChain } from "./IFreeHingedChain";
import type { IHingedChainPosed } from "./IHingedChainPosed";
import type { IProximal } from "./IProximal";
import { branchOf } from "./branchOf";

/**
 * Prepare `IHingedChainPlacer.free` of a prepared source, reading the end
 * joint toward the source's requested effector rotation, if any.
 */
export function prepareHingedChainFree(
  source: Pick<IAutoMovieFitChainToTargetProps, "effectorRotation">,
  prepared: IPrepareHingedChainSourceSource,
  posedAt: IHingedChainPosed,
): IFreeHingedChain {
  const { rig } = prepared;
  const readEffector: IFreeEffectorReader | null =
    source.effectorRotation === undefined || rig.effector === null
      ? null
      : rig.effector(source.effectorRotation, prepared.prepared);
  return (
    at: IPrepareHingedChainSourcePrepared,
    swivel: number,
    branch: number,
  ): AutoMovieEngineMotionKinematics.IHingedChainFreeFit => {
    const posed: AutoMovieEngineHingedArmSwivel.IPoseResult = posedAt(at).pose(
      at.branches[branchOf(at, branch)]!.theta,
    )(swivel);
    const { upper, lower }: IProximal = rig.proximal(posed);
    const effector: IFreeEffector | null =
      readEffector === null ? null : readEffector(posed);
    return {
      upper,
      lower,
      effector: effector?.pose ?? null,
      charts: {
        upper: rig.upperCharts(posed.upper),
        effector: effector?.charts ?? null,
      },
    };
  };
}
