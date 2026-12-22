import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Superpose corrections on a movement that has already begun.
 *
 * Each correction is one minimum-jerk unit from its own start to the contact, and
 * the movement beneath runs on (Flash and Henis 1991). Every unit ends at rest,
 * so none of them changes the speed of the contact.
 */
export function prepareStrikeUnits(
  units: readonly { readonly start: number; readonly displacement: Vector; readonly turn?: IAutoMovieQuaternion }[],
  contact: number,
): (pose: Frame, second: number) => Frame {
  const { share } = Sampling.prepareMinimumJerk();
  return (pose, second) => {
    let { position, rotation } = pose;
    for (const { start, displacement, turn } of units) {
      if (second <= start) continue;
      const weight: number = second >= contact ? 1 : share((second - start) / (contact - start));
      position = V.addScaled(position, displacement, weight);
      if (turn) rotation = Q.multiply(Q.prepareSlerp(Q.identity(), turn)(weight), rotation);
    }
    return { position, rotation };
  };
}
