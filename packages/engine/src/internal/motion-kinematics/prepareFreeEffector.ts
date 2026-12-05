import type { IAutoMovieFitChainToTargetProps, IAutoMovieQuaternion, AutoMovieHumanoidBone, IAutoMovieJointAxes, IAutoMovieRestFrame, IAutoMovieResolvedJointAngles } from "@automovie/interface";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";

import type { IFreeEffectorReader } from "./IFreeEffectorReader";
import type { IHingeCharts } from "./IHingeCharts";
import { prepareHingeCharts } from "./prepareHingeCharts";
import type { IFreeEffector } from "./IFreeEffector";

/**
 * Prepare the end joint's angles at the swivel before its range applies: the
 * requested effector rotation relative to the mid bone posed by the hinge alone
 * (no distal twist), decomposed on the end joint's clinical basis in its own
 * domain, as `prepareOrientChainEffector` reads the same rotation before it
 * splits the twist and projects; null without a requested rotation.
 */
export function prepareFreeEffector(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  { prepared, workspace }: IPrepareHingedChainSourceSource,
): IFreeEffectorReader | null {
  const rotation: IAutoMovieQuaternion | undefined = source.effectorRotation;
  if (rotation === undefined) return null;
  const effector: AutoMovieHumanoidBone = source.chain.effector;
  const basis: IAutoMovieJointAxes = workspace.rig.basis(
    effector,
    "decomposeJointRotation axes",
  );
  const frame: IAutoMovieRestFrame | undefined = source.restFrames?.[effector];
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      basis,
      frame,
      {
        bone: effector,
        constraint: AutoMovieEngineKinematics.getConstraint(
          effector,
          workspace.rig.bone(effector)?.constraint ?? null,
        ),
      },
    );
  const charts: IHingeCharts = prepareHingeCharts(effector, basis, frame);
  const restInverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    prepared.effectorBaseRotation,
  );
  return (
    posed: AutoMovieEngineHingedArmSwivel.IPoseResult,
  ): IFreeEffector => {
    const lower: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          prepared.upper.worldRotation,
          posed.upper,
        ),
        prepared.lowerRotation,
      ),
      posed.lower,
    );
    const local: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        restInverse,
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(lower),
          rotation,
        ),
      ),
    );
    return {
      pose: { bone: effector, ...decompose(local) },
      charts: charts(local),
    };
  };
}
