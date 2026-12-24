import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryDefaultJointAxes } from "../../kinematics/joint/AutoMovieGeometryDefaultJointAxes";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { IRig } from "../hinged-arm-fit/prepare-hinged-chain-source/IRig";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import { prepareHingedChainSource } from "../hinged-arm-fit/prepareHingedChainSource";
import { preparePosedHingeSwing } from "../hinged-arm-fit/preparePosedHingeSwing";
import type { IWorkspace as IPrepareChainFitWorkspace } from "../motion-chain/prepare-chain-fit/IWorkspace";
import type { IAdmittedHingedChain } from "./IAdmittedHingedChain";
import type { IFreeHingedChain } from "./IFreeHingedChain";
import type { IHingedCandidateModel } from "./IHingedCandidateModel";
import type { IPlaceHingedChain } from "./IPlaceHingedChain";
import { prepareHingedCandidateModel } from "./prepareHingedCandidateModel";
import { prepareHingedChainAdmitted } from "./prepareHingedChainAdmitted";
import { prepareHingedChainFree } from "./prepareHingedChainFree";
import { prepareHingedChainPlace } from "./prepareHingedChainPlace";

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
): AutoMovieGeometryMotionKinematics.IHingedChainPlacer {
  const prepared: IPrepareHingedChainSourceSource | null =
    prepareHingedChainSource(source, workspace, rig);
  if (prepared === null)
    return {
      place: (): null => null,
      free: (): null => null,
      admitted: (): [] => [],
    };
  const place: IPlaceHingedChain = prepareHingedChainPlace(
    prepared,
    prepared.rig.proximal,
  );
  const free: IFreeHingedChain = prepareHingedChainFree(source, prepared);
  // Only a closed-form reach reads the arcs, so a fit prepares none.
  let admitted: IAdmittedHingedChain | undefined;
  return {
    place: (
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): AutoMovieGeometryMotionKinematics.IHingedChainPlacement | null => {
      const at: IPrepareHingedChainSourcePrepared | null = prepared.at(
        props.target,
      );
      if (at === null) return null;
      return place(props, at, swivel, branch);
    },
    free: (
      props: IAutoMovieFitChainToTargetProps,
      swivel: number,
      branch: number,
    ): AutoMovieGeometryMotionKinematics.IHingedChainFreeFit | null => {
      const at: IPrepareHingedChainSourcePrepared | null = prepared.at(
        props.target,
      );
      if (at === null) return null;
      return free(at, swivel, branch);
    },
    admitted: (
      props: Pick<IAutoMovieFitChainToTargetProps, "target" | "bend">,
    ): AutoMovieGeometryMotionKinematics.IHingedChainAdmission[] => {
      const at: IPrepareHingedChainSourcePrepared | null = prepared.at(
        props.target,
      );
      if (at === null) return [];
      if (admitted === undefined) {
        const model: IHingedCandidateModel =
          workspace.stage.candidate ??
          prepareHingedCandidateModel(
            source,
            prepared.prepared,
            workspace.stage.constants,
          );
        admitted = prepareHingedChainAdmitted(
          source,
          prepared,
          workspace.rig,
          model,
        );
      }
      const pole: IAutoMovieVector3 =
        props.bend ??
        AutoMovieGeometryVector3.subtract(
          prepared.prepared.upper.worldPosition,
          preparePosedHingeSwing(
            source,
            prepared.prepared,
            source.jointAxes?.[source.chain.lower] ??
              AutoMovieGeometryDefaultJointAxes,
          )(source.pose),
        );
      return admitted(at, pole);
    },
  };
}
