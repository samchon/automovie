import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { IHumanHandrimStrokeDataGrip } from "./IHumanHandrimStrokeDataGrip";

/**
 * Carry a sampled grip from one chair placement into another.
 */
export function prepareHumanHandrimStrokeDataCarry(
  from: IAutoMovieRigidTransform,
): (grip: IHumanHandrimStrokeDataGrip, to: IAutoMovieRigidTransform) => IHumanHandrimStrokeDataGrip {
  const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    from.rotation,
  );
  return (grip: IHumanHandrimStrokeDataGrip, to: IAutoMovieRigidTransform): IHumanHandrimStrokeDataGrip => {
    const swing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      to.rotation,
      back,
    );
    return {
      ...grip,
      point: AutoMovieEngineVector3.add(
        to.position,
        AutoMovieEngineQuaternion.rotateVector(
          swing,
          AutoMovieEngineVector3.subtract(grip.point, from.position),
        ),
      ),
      normal: AutoMovieEngineQuaternion.rotateVector(swing, grip.normal),
      axis: AutoMovieEngineQuaternion.rotateVector(swing, grip.axis!),
    };
  };
}
