import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieGeometryKinematicsJointRotation } from "../../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import type { IResolvePreparedChainLowerSource } from "../resolve-prepared-chain-lower/IResolvePreparedChainLowerSource";
import { prepareComposer } from "../resolve-prepared-chain-lower/prepareComposer";
import { prepareFromRotations } from "../resolve-prepared-chain-lower/prepareFromRotations";
import type { IReading } from "./IReading";

/**
 * A reader that admits every changed chain record before composing the shared lower prefix.
 */
export function prepareRead(
  source: IResolvePreparedChainLowerSource,
): (joints: readonly IAutoMovieJointPose[]) => IReading {
  const { chain } = source.prepared;
  const composeUpper: AutoMovieGeometryKinematicsJointRotation.IComposer =
    prepareComposer(source, chain.upper);
  const composeLower: AutoMovieGeometryKinematicsJointRotation.IComposer =
    prepareComposer(source, chain.lower);
  const composeEffector: AutoMovieGeometryKinematicsJointRotation.IComposer =
    prepareComposer(source, chain.effector);
  const fromRotations: (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ) => IAutoMovieChainBone = prepareFromRotations(source.prepared);
  return (joints: readonly IAutoMovieJointPose[]): IReading => {
    let upperArticulation: IAutoMovieQuaternion | undefined;
    let lowerArticulation: IAutoMovieQuaternion | undefined;
    let endArticulation: IAutoMovieQuaternion | undefined;

    // Full FK admits records before replacing a duplicate. The preparation
    // already admitted every unchanged non-chain record, so this scan must
    // still admit every possibly changed chain record in the original order.
    for (const joint of joints)
      if (joint.bone === chain.upper) upperArticulation = composeUpper(joint);
      else if (joint.bone === chain.lower)
        lowerArticulation = composeLower(joint);
      else if (joint.bone === chain.effector)
        endArticulation = composeEffector(joint);
    return {
      lower: fromRotations(
        upperArticulation ?? AutoMovieGeometryQuaternion.identity(),
        lowerArticulation ?? AutoMovieGeometryQuaternion.identity(),
      ),
      endArticulation,
    };
  };
}
