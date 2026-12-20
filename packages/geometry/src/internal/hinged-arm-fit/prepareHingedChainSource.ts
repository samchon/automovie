import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IWorkspace as IPrepareChainFitWorkspace } from "../motion-chain/prepare-chain-fit/IWorkspace";
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "./prepare-hinged-chain-source/IPrepared";
import type { IRig } from "./prepare-hinged-chain-source/IRig";
import type { ISource as IPrepareHingedChainSourceSource } from "./prepare-hinged-chain-source/ISource";
import { prepareHingedChainRig } from "./prepareHingedChainRig";

/**
 * Prepare the part of a hinged request its target does not change, once for
 * every target of one unchanged source: the fit's chain preparation
 * (`prepareChainFit`: the rig-only constants, the clinical domains and the
 * articulation-free frames under the source pose), the rig stage
 * (`prepareHingedChainRig`) and the swivel geometry under the source's root
 * frame. Each target then costs only its swivel chain and bend-branch roots
 * (`ISource.at`), the same arithmetic on the same prepared records as a
 * one-shot preparation of that target, so the result is the same to the bit.
 * This is the model/data split of pinocchio (b4a2283,
 * `include/pinocchio/src/algorithm/kinematics.hxx`,
 * `forwardKinematics(model, data, q)`): the model is built once and each
 * query writes only its data.
 *
 * The source's target is not read. Keep every source field (rig, pose,
 * chain, topology, clinical tables, reference) unchanged while the result
 * is in use; the result holds no reading of any target.
 *
 * @param props The fit request; its target is not read.
 * @param workspace The request's own chain preparation.
 * @param rig The chain's rig stage where a limb prepared it for the same
 *   chain, clinical tables and rest geometry; null for a chain it found no
 *   hinge.
 * @returns The source, or null when it is not a hinged two-bone chain or is
 *   degenerate.
 */
export function prepareHingedChainSource(
  props: IAutoMovieFitChainToTargetProps,
  workspace: IPrepareChainFitWorkspace = prepareChainFit(props),
  rig?: IRig | null,
): IPrepareHingedChainSourceSource | null {
  const prepared: IPrepareChainFitWorkspace["prepared"] = workspace.prepared;
  if (prepared === null) return null;
  const hinged: IRig | null =
    rig === undefined
      ? prepareHingedChainRig(
          props,
          prepared,
          workspace.rig,
          props.effectorRotation !== undefined,
          workspace.stage.swivel ?? undefined,
        )
      : rig;
  if (hinged === null) return null;
  const geometry: IAutoMovieHingedArmSwivel.IPrepared =
    workspace.rig.hingedGeometry() ?? hinged.swivel(prepared.upper);
  const range: IAutoMovieHingedChainGeometry["range"] | null = hinged.range;
  return {
    workspace,
    prepared,
    rig: hinged,
    geometry,
    upperBasis: hinged.upperBasis,
    lowerBasis: hinged.lowerBasis,
    at: (
      target: IAutoMovieVector3,
    ): IPrepareHingedChainSourcePrepared | null => {
      const chain: IAutoMovieHingedChainGeometry = {
        upper: prepared.upper,
        midOffset: prepared.lowerOffset,
        midRest: prepared.lowerRotation,
        endOffset: prepared.effectorOffset,
        hinge: hinged.hinge,
        target,
        ...(range === null ? {} : { range }),
      };
      const posed: IAutoMovieHingedArmSwivel.IPreparedTarget =
        geometry.target(target, range ?? undefined);
      const branches: IAutoMovieHingedArmSwivel.IStop[] | null = posed.branches();
      if (branches === null || branches.length === 0) return null;
      return {
        workspace,
        prepared,
        upperBasis: hinged.upperBasis,
        lowerBasis: hinged.lowerBasis,
        chain,
        posed,
        branches,
      };
    },
  };
}
