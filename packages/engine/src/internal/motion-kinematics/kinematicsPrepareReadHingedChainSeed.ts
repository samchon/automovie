import type { IAutoMovieFitChainToTargetProps, IAutoMovieVector3, IAutoMovieJointPose, IAutoMovieSwivelSeed, IAutoMovieHingedChainGeometry, IAutoMovieQuaternion, IAutoMovieHingedArmSwivel } from "@automovie/interface";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { prepareHingedChainSource } from "../hinged-arm-fit/prepareHingedChainSource";
import type { IWorkspace as IPrepareChainFitWorkspace } from "../motion-chain/prepare-chain-fit/IWorkspace";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

import type { IHingedChainPosed } from "./IHingedChainPosed";
import { prepareHingedChainPosed } from "./prepareHingedChainPosed";
import { hingedGeometryOf } from "./hingedGeometryOf";

/**
 * Prepare the swivel and bend branch of a posed hinged chain, in the frame the
 * fit's seeds, `IAutoMovieSwivelNear` and the placer use.
 */
export function kinematicsPrepareReadHingedChainSeed(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
): (
  target: IAutoMovieVector3,
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
) => IAutoMovieSwivelSeed | null {
  const workspace: IPrepareChainFitWorkspace = prepareChainFit(source);
  const prepared: IPrepareHingedChainSourceSource | null =
    prepareHingedChainSource(
      { ...source, target: { x: 0, y: 0, z: 0 } },
      workspace,
    );
  if (prepared === null) return (): null => null;
  const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      prepared.upperBasis,
      source.restFrames?.[source.chain.upper],
    );
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      prepared.lowerBasis,
      source.restFrames?.[source.chain.lower],
    );
  const posedAt: IHingedChainPosed = prepareHingedChainPosed(
    source,
    prepared.prepared,
  );
  const swivelOf: (
    root: IAutoMovieHingedChainGeometry["upper"],
    target: IAutoMovieVector3,
    upper: IAutoMovieQuaternion,
    theta: number,
  ) => number = AutoMovieEngineHingedArmSwivel.prepareRead(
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
    const posed: IAutoMovieHingedArmSwivel.IPreparedTarget = posedAt(at);
    let branch: number = 0;
    let nearest: number = Infinity;
    at.branches.forEach(
      (stop: IAutoMovieHingedArmSwivel.IStop, index: number): void => {
        const apart: number = AutoMovieEngineQuaternion.angle(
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
