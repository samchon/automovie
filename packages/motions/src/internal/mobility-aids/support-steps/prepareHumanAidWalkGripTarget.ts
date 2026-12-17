import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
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
  side?: AutoMovieHumanSide,
): (world: IAutoMovieRigidTransform) => IHumanRideHandsMaterialGrip {
  // Handle length runs along local +X, even on a model whose rail runs
  // fore and aft. Slide and roll in that same frame before placing the aid.
  const rod: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const approach: IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(rod)(angle);
  const radius: number = (contact.aperture ?? 0) / 2;
  const axis: IAutoMovieVector3 =
    AutoMovieCoreQuaternion.rotateVector(contact.frame.rotation, rod);
  // A longitudinal rail has two transverse approaches. Choose the one
  // with fingers pointing inward and keep it through every turn. Choosing
  // against the walker's current heading can flip the grip at a right angle.
  const across = side === undefined
    ? undefined
    : Math.abs(axis.z) > Math.abs(axis.x)
      ? (axis.z > 0) === (side === "left")
        ? 1
        : -1
      : axis.x >= 0
        ? 1
        : -1;
  const station: IAutoMovieVector3 =
    AutoMovieCoreVector3.addScaled(contact.frame.translation, axis, offset);
  const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.multiply(contact.frame.rotation, approach),
    { x: 0, y: 1, z: 0 },
  );
  const placement = palm === undefined
    ? undefined
    : preparePlaceRideReinPalm(palm);
  return (world: IAutoMovieRigidTransform): IHumanRideHandsMaterialGrip => {
    return {
      point: AutoMovieCoreVector3.add(
        world.position,
        AutoMovieCoreQuaternion.rotateVector(world.rotation, station),
      ),
      normal: AutoMovieCoreQuaternion.rotateVector(world.rotation, normal),
      axis: AutoMovieCoreQuaternion.rotateVector(world.rotation, axis),
      radius,
      ...(across === undefined ? {} : { across }),

      // The existing surface-aligned hand fit reads this wrist-relative frame.
      ...(placement === undefined ? {} : { reinPalm: placement }),
    };
  };
}
