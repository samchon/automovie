import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";
import { prepareHingedChainSource } from "../hinged-arm-fit/prepareHingedChainSource";
import type { IWorkspace as IPrepareChainFitWorkspace } from "../motion-chain/prepare-chain-fit/IWorkspace";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { IHingedChainPosed } from "./IHingedChainPosed";
import { prepareHingedChainPosed } from "./prepareHingedChainPosed";
import type { IProximalAngles } from "./IProximalAngles";
import { prepareProximalAngles } from "./prepareProximalAngles";
import type { IPlaceHingedChain } from "./IPlaceHingedChain";
import { prepareHingedChainPlace } from "./prepareHingedChainPlace";
import type { IFreeHingedChain } from "./IFreeHingedChain";
import { prepareHingedChainFree } from "./prepareHingedChainFree";

/**
 * Prepare one unchanged source for hinged-chain placements and readings at
 * any target, swivel and bend branch, without searching, building the chain's
 * rig setup once.
 */
export function kinematicsPrepareHingedChainAt(
  source: IAutoMovieFitChainToTargetProps,
  workspace: IPrepareChainFitWorkspace,
): AutoMovieEngineMotionKinematics.IHingedChainPlacer {
  const prepared: IPrepareHingedChainSourceSource | null =
    prepareHingedChainSource(source, workspace);
  if (prepared === null)
    return { place: (): null => null, free: (): null => null };
  const posedAt: IHingedChainPosed = prepareHingedChainPosed(
    source,
    prepared.prepared,
  );
  const proximal: IProximalAngles = prepareProximalAngles(source, prepared);
  const place: IPlaceHingedChain = prepareHingedChainPlace(
    prepared,
    posedAt,
    proximal,
  );
  const free: IFreeHingedChain = prepareHingedChainFree(
    source,
    prepared,
    posedAt,
    proximal,
  );
  return {
    place: (
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): AutoMovieEngineMotionKinematics.IHingedChainPlacement | null => {
      const at: IPrepareHingedChainSourcePrepared | null = prepared.at(
        props.target,
      );
      return at === null ? null : place(props, at, swivel, branch);
    },
    free: (
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): AutoMovieEngineMotionKinematics.IHingedChainFreeFit | null => {
      const at: IPrepareHingedChainSourcePrepared | null = prepared.at(
        props.target,
      );
      return at === null ? null : free(at, swivel, branch);
    },
  };
}
