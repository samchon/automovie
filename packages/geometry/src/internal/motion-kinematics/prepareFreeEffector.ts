import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { AutoMovieGeometryJointRomOperations as SharedJointRom } from "../../operations/AutoMovieGeometryJointRomOperations";
const readJointRomConstraint = SharedJointRom.readJointRomConstraint;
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
  rig: Pick<AutoMovieGeometryMotionKinematics.IHingedChainFitRig, "basis" | "bone">,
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
    AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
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
    const restInverse: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.inverse(
      prepared.effectorBaseRotation,
    );
    return (
      posed: AutoMovieGeometryHingedArmSwivel.IPoseResult,
    ): IFreeEffector => {
      const lower: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(
          AutoMovieGeometryQuaternion.multiply(
            prepared.upper.worldRotation,
            posed.upper,
          ),
          prepared.lowerRotation,
        ),
        posed.lower,
      );
      const local: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.normalize(
        AutoMovieGeometryQuaternion.multiply(
          restInverse,
          AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.inverse(lower),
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
