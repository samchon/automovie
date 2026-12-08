import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanHand,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePlaceRideReinPalm } from "../../rider-placement/equestrian/preparePlaceRideReinPalm";
import type { IHumanRideHandsMaterialGrip } from "../../rider-placement/riding/IHumanRideHandsMaterialGrip";

/**
 * Prepare the conversion of a model grip into the world grip role the native
 * holding solver expects, for a grip offset and approach.
 */
export function prepareHumanAidWalkGripTarget(
  contact: IAutoMovieAffordance,
  offset: number,
  angle: number,
  palm?: IAutoMovieMotionHumanHand.IFrame,
): (world: IAutoMovieRigidTransform) => IHumanRideHandsMaterialGrip {
  const approach: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(angle);
  const radius: number = (contact.aperture ?? 0) / 2;
  const along: IAutoMovieVector3 = { x: 0, y: 0, z: offset };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const rod: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const placement = palm === undefined
    ? undefined
    : preparePlaceRideReinPalm(palm);
  return (world: IAutoMovieRigidTransform): IHumanRideHandsMaterialGrip => {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      world.rotation,
      contact.frame.rotation,
    );
    return {
      point: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          world.position,
          AutoMovieEngineQuaternion.rotateVector(
            world.rotation,
            contact.frame.translation,
          ),
        ),
        AutoMovieEngineQuaternion.rotateVector(rotation, along),
      ),
      normal: AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(rotation, approach),
        up,
      ),
      axis: AutoMovieEngineQuaternion.rotateVector(rotation, rod),
      radius,

      // The existing surface-aligned hand fit reads this wrist-relative frame.
      ...(placement === undefined ? {} : { reinPalm: placement }),
    };
  };
}
