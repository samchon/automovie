import type { IAutoMovieFitChainToTargetProps } from "@automovie/interface";

import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { IRig } from "../hinged-arm-fit/prepare-hinged-chain-source/IRig";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import { prepareHingedChainSource } from "../hinged-arm-fit/prepareHingedChainSource";
import type { IWorkspace as IPrepareChainFitWorkspace } from "../motion-chain/prepare-chain-fit/IWorkspace";
import type { IFreeHingedChain } from "./IFreeHingedChain";
import type { IHingedChainPosed } from "./IHingedChainPosed";
import type { IPlaceHingedChain } from "./IPlaceHingedChain";
import { prepareHingedChainFree } from "./prepareHingedChainFree";
import { prepareHingedChainPlace } from "./prepareHingedChainPlace";
import { prepareHingedChainPosed } from "./prepareHingedChainPosed";

/**
 * Prepare one unchanged source for hinged-chain placements and readings at
 * any target, swivel and bend branch, without searching, building the chain's
 * rig setup once.
 *
 * @param source The fit request every call shares; its target is not read.
 * @param workspace The source's own chain preparation.
 * @param rig The chain's rig stage where a limb prepared it
 *   (`prepareHingedChainRig`) for the same chain and clinical tables.
 * @returns The placer.
 */
export function kinematicsPrepareHingedChainAt(
  source: IAutoMovieFitChainToTargetProps,
  workspace: IPrepareChainFitWorkspace,
  rig?: IRig | null,
): AutoMovieEngineMotionKinematics.IHingedChainPlacer {
  const prepared: IPrepareHingedChainSourceSource | null =
    prepareHingedChainSource(source, workspace, rig);
  if (prepared === null)
    return { place: (): null => null, free: (): null => null };
  const posedAt: IHingedChainPosed = prepareHingedChainPosed(prepared);
  const place: IPlaceHingedChain = prepareHingedChainPlace(
    prepared,
    posedAt,
    prepared.rig.proximal,
  );
  const free: IFreeHingedChain = prepareHingedChainFree(
    source,
    prepared,
    posedAt,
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
