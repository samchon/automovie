import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import { isWhole } from "./isWhole";

/**
 * Give the bodies of a motion the links that their rigs were admitted without.
 *
 * Every number of the motion stays. The further coordinates have no curve, and a reading of the
 * motion takes their values from their leaders.
 */
export function wholeMotion(
  motion: IAutoMovieStagedMotion,
): IAutoMovieStagedMotion {
  if (motion.bodies.every(({ rig }) => !rig.whole || isWhole(rig)))
    return motion;
  const expanded = new Map<IAutoMovieStagedBody["rig"], IAutoMovieStagedBody["rig"]>();
  return {
    ...motion,
    bodies: motion.bodies.map((body): IAutoMovieStagedBody => {
      if (!body.rig.whole || isWhole(body.rig)) return body;
      let rig = expanded.get(body.rig);
      if (!rig) {
        rig = AutoMovieGeometryRigPoseOperations.prepareWholeRig(body.rig).rig;
        expanded.set(body.rig, rig);
      }
      const coordinates: Int32Array = new Int32Array(rig.coordinates.length).fill(
        -1,
      );
      coordinates.set(body.coordinates);
      const still: Float64Array = Float64Array.from(
        rig.coordinates,
        ({ rest }) => rest,
      );
      still.set(body.still);
      return { ...body, rig, coordinates, still };
    }),
  };
}
