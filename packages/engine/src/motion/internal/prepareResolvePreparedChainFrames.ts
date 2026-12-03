import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { resolvePreparedChainLower } from "./resolvePreparedChainLower";
import { AutoMovieEngineMotionPlanting } from "../AutoMovieEngineMotionPlanting";

/*
 * Readers of a fitted chain's mid and effector frames without walking unrelated
 * bones. The root transform, ancestor pose and fixed intermediate joints must
 * match preparation; only the three chain articulations may differ. Clinical
 * tables must be the actual skeleton-merged tables used to prepare and fit the
 * chain.
 */
export function prepareResolvePreparedChainFrames(
  source: resolvePreparedChainLower.IResolvePreparedChainLowerSource,
): prepareResolvePreparedChainFrames.IFramesReader {
  const { prepared } = source;
  const read: (joints: readonly IAutoMovieJointPose[]) => IReading =
    prepareRead(source);
  const effectorRotation: (reading: IReading) => IAutoMovieQuaternion =
    prepareEffectorRotation(prepared);
  const effectorOf: (lower: IAutoMovieChainBone) => IAutoMovieVector3 =
    AutoMovieEngineMotionPlanting.prepareResolvePreparedChainEffector(prepared);
  return {
    frames: (joints: readonly IAutoMovieJointPose[]): prepareResolvePreparedChainFrames.IFrames => {
      const reading: IReading = read(joints);
      return {
        lower: reading.lower,
        effector: {
          worldPosition: effectorOf(reading.lower),
          worldRotation: effectorRotation(reading),
        },
      };
    },
    lower: (joints: readonly IAutoMovieJointPose[]): IAutoMovieChainBone =>
      read(joints).lower,
    rotation: (joints: readonly IAutoMovieJointPose[]): IAutoMovieQuaternion =>
      effectorRotation(read(joints)),
  };
}

export namespace prepareResolvePreparedChainFrames {
  /*
   * Complete frames, a lower frame or an effector rotation after the same
   * admission of the records, whose authored order is significant: the last
   * record of each bone wins as in resolvePose.
   */
  export interface IFramesReader {
    /*
     * The mid and effector frames.
     */
    frames: (joints: readonly IAutoMovieJointPose[]) => prepareResolvePreparedChainFrames.IFrames;

    /*
     * Read only the lower frame after admitting every chain record, including
     * overwritten or otherwise unused end records, in authored order. The
     * preparation, root, non-chain pose and clinical mapping premises of the
     * complete-frame entry apply unchanged. Returns one fresh lower frame.
     */
    lower: (joints: readonly IAutoMovieJointPose[]) => IAutoMovieChainBone;

    /*
     * Read only the actual effector world rotation after the identical complete
     * chain admission and lower prefix. The same stable prepared-input premises
     * apply; no effector world position or full-frame adapter is assembled.
     */
    rotation: (joints: readonly IAutoMovieJointPose[]) => IAutoMovieQuaternion;
  }

  /*
   * Mid and effector world frames in the prepared model-metre frame.
   */
  export interface IFrames {
    /*
     * Mid frame used to recover its articulation-free parent and orient the
     * effector.
     */
    lower: IAutoMovieChainBone;

    /*
     * Actual effector frame, including its own current articulation.
     */
    effector: IAutoMovieChainBone;
  }
}

/*
 * Compose the actual end articulation through the same captured fixed frame for
 * every rotation reader.
 */
function prepareEffectorRotation({
  effectorBaseRotation,
}: Pick<
  IAutoMoviePreparedChainPlant,
  "effectorBaseRotation"
>): (reading: IReading) => IAutoMovieQuaternion {
  return (reading: IReading): IAutoMovieQuaternion =>
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        reading.lower.worldRotation,
        effectorBaseRotation,
      ),
      reading.endArticulation ?? AutoMovieEngineQuaternion.identity(),
    );
}

/*
 * A reader that admits every changed chain record before composing the shared lower prefix.
 */
function prepareRead(
  source: resolvePreparedChainLower.IResolvePreparedChainLowerSource,
): (joints: readonly IAutoMovieJointPose[]) => IReading {
  const { chain } = source.prepared;
  const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
    resolvePreparedChainLower.prepareComposer(source, chain.upper);
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
    resolvePreparedChainLower.prepareComposer(source, chain.lower);
  const composeEffector: AutoMovieEngineKinematicsJointRotation.IComposer =
    resolvePreparedChainLower.prepareComposer(source, chain.effector);
  const fromRotations: (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ) => IAutoMovieChainBone = resolvePreparedChainLower.prepareFromRotations(
    source.prepared,
  );
  return (joints: readonly IAutoMovieJointPose[]): IReading => {
    let upperArticulation: IAutoMovieQuaternion | undefined;
    let lowerArticulation: IAutoMovieQuaternion | undefined;
    let endArticulation: IAutoMovieQuaternion | undefined;

    // Full FK admits records before replacing a duplicate. The preparation
    // already admitted every unchanged non-chain record, so this scan must
    // still admit every possibly changed chain record in the original order.
    for (const joint of joints)
      if (joint.bone === chain.upper)
        upperArticulation = composeUpper(joint);
      else if (joint.bone === chain.lower)
        lowerArticulation = composeLower(joint);
      else if (joint.bone === chain.effector)
        endArticulation = composeEffector(joint);
    return {
      lower: fromRotations(
        upperArticulation ?? AutoMovieEngineQuaternion.identity(),
        lowerArticulation ?? AutoMovieEngineQuaternion.identity(),
      ),
      endArticulation,
    };
  };
}

/*
 * Completed ordered admission and the shared lower prefix; no effector frame is
 * assembled here.
 */
interface IReading {
  /*
   * Fresh lower world frame composed from the admitted last articulations.
   */
  lower: IAutoMovieChainBone;

  /*
   * Last end quaternion, after every end duplicate was admitted in order.
   */
  endArticulation: IAutoMovieQuaternion | undefined;
}
