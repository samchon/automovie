import type {
  IAutoMovieChainBone,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";

/**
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
      AutoMovieGeometryQuaternion.multiply(prepared.upper.worldRotation, upper);
    const lowerPosition: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      prepared.upper.worldPosition,
      AutoMovieGeometryQuaternion.rotateVector(
        upperRotation,
        prepared.lowerOffset,
      ),
    );
    const lowerRotation: IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(
          upperRotation,
          prepared.lowerRotation,
        ),
        lower,
      );
    return { worldPosition: lowerPosition, worldRotation: lowerRotation };
  };
}
