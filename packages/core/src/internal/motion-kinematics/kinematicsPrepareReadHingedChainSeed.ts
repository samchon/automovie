import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";
import { AutoMovieCoreKinematicsJointRotation } from "../../kinematics/joint/AutoMovieCoreKinematicsJointRotation";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import { prepareHingedChainSource } from "../hinged-arm-fit/prepareHingedChainSource";
import type { IWorkspace as IPrepareChainFitWorkspace } from "../motion-chain/prepare-chain-fit/IWorkspace";
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { hingedGeometryOf } from "./hingedGeometryOf";

/**
 * Prepare the swivel and bend branch of a posed hinged chain, in the frame the
 * fit's seeds, `IAutoMovieSwivelNear` and the placer use.
 */
export function kinematicsPrepareReadHingedChainSeed(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  workspace: IPrepareChainFitWorkspace = prepareChainFit(source),
): (
  target: IAutoMovieVector3,
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
) => IAutoMovieSwivelSeed | null {
  const prepared: IPrepareHingedChainSourceSource | null =
    prepareHingedChainSource(
      { ...source, target: { x: 0, y: 0, z: 0 } },
      workspace,
    );
  if (prepared === null) return (): null => null;
  const composeUpper: AutoMovieCoreKinematicsJointRotation.IComposer =
    AutoMovieCoreKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      prepared.upperBasis,
      source.restFrames?.[source.chain.upper],
    );
  const composeLower: AutoMovieCoreKinematicsJointRotation.IComposer =
    AutoMovieCoreKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      prepared.lowerBasis,
      source.restFrames?.[source.chain.lower],
    );
  const swivelOf: (
    root: IAutoMovieHingedChainGeometry["upper"],
    target: IAutoMovieVector3,
    upper: IAutoMovieQuaternion,
    theta: number,
  ) => number = AutoMovieCoreHingedArmSwivel.prepareRead(
    hingedGeometryOf(source, prepared.prepared),
  );
  return (
    target: IAutoMovieVector3,
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ): IAutoMovieSwivelSeed | null => {
    const at: IPrepareHingedChainSourcePrepared | null = prepared.at(target);
    if (at === null) return null;
    const root: IAutoMovieQuaternion = composeUpper(upper);
    const mid: IAutoMovieQuaternion = composeLower(lower);
    const posed: IAutoMovieHingedArmSwivel.IPreparedTarget = at.posed;
    let branch: number = 0;
    let nearest: number = Infinity;
    at.branches.forEach(
      (stop: IAutoMovieHingedArmSwivel.IStop, index: number): void => {
        const apart: number = AutoMovieCoreQuaternion.angle(
          posed.pose(stop.theta)(0).lower,
          mid,
        );
        if (apart < nearest) {
          nearest = apart;
          branch = index;
        }
      },
    );
    return {
      swivel: swivelOf(
        at.chain.upper,
        at.chain.target,
        root,
        at.branches[branch]!.theta,
      ),
      branch,
      // The mid joint's distal twist, which a prescribed placement from the
      // seed places again and a fit continued from it keeps the basin of
      // (`IAutoMovieSwivelSeed.twist`).
      ...(typeof lower.twist === "number" ? { twist: lower.twist } : {}),
    };
  };
}
