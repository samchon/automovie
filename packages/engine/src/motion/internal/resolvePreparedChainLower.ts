import type {
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";

/*
 * The shared two-joint FK prefix for records or already admitted articulations.
 */
export namespace resolvePreparedChainLower {
  /*
   * Compose a mid frame from two already converted chain articulations. The
   * caller must use the preparation's clinical mapping and keep root, ancestors
   * and intermediate joints unchanged. Missing articulations are identity, as
   * in full FK; no unused clinical basis is admitted here.
   *
   * States admitted-quaternion input, stable prepared dependencies and
   * missing-articulation meaning. Composes prepared root frame, upper
   * articulation, fixed root-to-mid transform and lower articulation in the
   * original two-stage FK order. This prefix owns the rigid compositions for
   * both clinical candidates and an authored-order admission scan, so
   * validation order can change without duplicating FK mathematics. Accepts
   * actual admitted articulations rather than an ideal target; identity applies
   * only to an absent articulation, not an arbitrary clinical zero. Constant
   * quaternion/vector work with no clinical reconversion or skeleton walk; the
   * caller reuses the quaternion work its admission scan already completed.
   * Prepared fixed transforms and the exact completed articulation conversions
   * are reused; changed parent or intermediate inputs require new preparation.
   * Returns one fresh frame, retaining no inputs, cache, handles or tasks after
   * return.
   */
  export function prepareFromRotations(
    prepared: IAutoMoviePreparedChainPlant,
  ): (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ) => IAutoMovieChainBone {
    return (
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ): IAutoMovieChainBone => {
      const upperRotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(prepared.upper.worldRotation, upper);
      const lowerPosition: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        prepared.upper.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(
          upperRotation,
          prepared.lowerOffset,
        ),
      );
      const lowerRotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            upperRotation,
            prepared.lowerRotation,
          ),
          lower,
        );
      return { worldPosition: lowerPosition, worldRotation: lowerRotation };
    };
  }

  /*
   * The composer of one chain bone's records. Without a rig the bone's clinical
   * axes are admitted here, and axes that are refused refuse at a record, so a
   * bone without one is never refused.
   */
  export function prepareComposer(
    source: Omit<resolvePreparedChainLower.IResolvePreparedChainLowerSource, "prepared">,
    bone: IAutoMovieJointPose["bone"],
  ): AutoMovieEngineKinematicsJointRotation.IComposer {
    if (source.rig !== undefined)
      return source.rig.composer(bone, source.restFrames?.[bone]);
    try {
      return AutoMovieEngineKinematics.prepareJointToQuaternion(
        source.jointAxes?.[bone],
        source.restFrames?.[bone],
      );
    } catch (refusal) {
      return (): never => {
        throw refusal;
      };
    }
  }

  /*
   * A reader of only a prepared chain's mid frame after its two supplied
   * articulations. Parent and intermediate bones must remain as they were during
   * preparation. An optional matching rig shares the basis admission; both
   * current joint articulations are still converted in their original order on
   * every read.
   */
  export function prepareResolvePreparedChainLower(
    source: resolvePreparedChainLower.IResolvePreparedChainLowerSource,
  ): (
    upper: IAutoMovieJointPose,
    lower: IAutoMovieJointPose,
  ) => IAutoMovieChainBone {
    const fromRotations: (
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
    ) => IAutoMovieChainBone = resolvePreparedChainLower.prepareFromRotations(
      source.prepared,
    );
    const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
      resolvePreparedChainLower.prepareComposer(
        source,
        source.prepared.chain.upper,
      );
    const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
      resolvePreparedChainLower.prepareComposer(
        source,
        source.prepared.chain.lower,
      );
    return (
      upper: IAutoMovieJointPose,
      lower: IAutoMovieJointPose,
    ): IAutoMovieChainBone =>
      fromRotations(composeUpper(upper), composeLower(lower));
  }

  /*
   * One unchanged prepared parent frame and its clinical mappings.
   */
  export interface IResolvePreparedChainLowerSource extends Pick<
    IAutoMovieSolvePreparedChainPlantProps,
    "prepared" | "jointAxes" | "restFrames"
  > {
    /*
     * Optional basis owner of this exact unchanged rig and mappings.
     */
    rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig;
  }
}
