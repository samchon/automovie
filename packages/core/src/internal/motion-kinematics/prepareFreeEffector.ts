import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";
import { AutoMovieCoreKinematicsJointRotation } from "../../kinematics/joint/AutoMovieCoreKinematicsJointRotation";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { AutoMovieCoreMotionKinematics } from "../../motion/evaluation/AutoMovieCoreMotionKinematics";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import type { IFreeEffector } from "./IFreeEffector";
import type { IFreeEffectorReader } from "./IFreeEffectorReader";
import type { IHingeCharts } from "./IHingeCharts";
import { prepareHingeCharts } from "./prepareHingeCharts";

/**
 * Prepare the end joint's angles at the swivel before its range applies: the
 * requested effector rotation relative to the mid bone posed by the hinge alone
 * (no distal twist), decomposed on the end joint's clinical basis in its own
 * domain, as `prepareOrientChainEffector` reads the same rotation before it
 * splits the twist and projects.
 *
 * The rig fixes the basis, the domain and both charts, prepared here once; the
 * requested rotation and the chain a pose places are the next stage's.
 */
export function prepareFreeEffector(
  props: Pick<IAutoMovieFitChainToTargetProps, "chain" | "restFrames">,
  rig: Pick<AutoMovieCoreMotionKinematics.IHingedChainFitRig, "basis" | "bone">,
): (
  rotation: IAutoMovieQuaternion,
  prepared: Pick<
    IAutoMoviePreparedChainPlant,
    "upper" | "lowerRotation" | "effectorBaseRotation"
  >,
) => IFreeEffectorReader {
  const effector: AutoMovieHumanoidBone = props.chain.effector;
  const basis: IAutoMovieJointAxes = rig.basis(
    effector,
    "decomposeJointRotation axes",
  );
  const frame: IAutoMovieRestFrame | undefined = props.restFrames?.[effector];
  const decompose: (q: IAutoMovieQuaternion) => IAutoMovieResolvedJointAngles =
    AutoMovieCoreKinematicsJointRotation.prepareDecomposeJointRotation(
      basis,
      frame,
      {
        bone: effector,
        constraint: readJointRomConstraint(
          effector,
          rig.bone(effector)?.constraint ?? null,
        ),
      },
    );
  const charts: IHingeCharts = prepareHingeCharts(effector, basis, frame);
  return (rotation, prepared): IFreeEffectorReader => {
    const restInverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
      prepared.effectorBaseRotation,
    );
    return (posed: AutoMovieCoreHingedArmSwivel.IPoseResult): IFreeEffector => {
      const lower: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.multiply(
            prepared.upper.worldRotation,
            posed.upper,
          ),
          prepared.lowerRotation,
        ),
        posed.lower,
      );
      const local: IAutoMovieQuaternion = AutoMovieCoreQuaternion.normalize(
        AutoMovieCoreQuaternion.multiply(
          restInverse,
          AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.inverse(lower),
            rotation,
          ),
        ),
      );
      return {
        pose: { bone: effector, ...decompose(local) },
        charts: charts(local),
      };
    };
  };
}
