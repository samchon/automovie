import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";

import type { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import type { IFreeEffector } from "./IFreeEffector";
import type { IFreeEffectorReader } from "./IFreeEffectorReader";
import type { IFreeHingedChain } from "./IFreeHingedChain";
import type { IProximal } from "./IProximal";
import { branchOf } from "./branchOf";

/**
 * Prepare `IHingedChainPlacer.free` of a prepared source, reading the end
 * joint toward the source's requested effector rotation, if any.
 */
export function prepareHingedChainFree(
  source: Pick<IAutoMovieFitChainToTargetProps, "effectorRotation">,
  prepared: IPrepareHingedChainSourceSource,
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
  ): AutoMovieGeometryMotionKinematics.IHingedChainFreeFit => {
    const posed: AutoMovieGeometryHingedArmSwivel.IPoseResult = at.posed.pose(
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
