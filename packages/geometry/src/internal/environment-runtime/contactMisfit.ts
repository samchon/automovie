import type {
  IAutoMoviePropRelationFreedom,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { invertFrame } from "../model-runtime/invertFrame";
import { compose } from "../rigid-transforms/transform/compose";
import { rotateVector } from "../rotation/quaternion";
import { distance, length } from "../vectors/vector3";

/**
 * How far a prop's contact frame lies from the frame it fits, in metres; 0 where
 * the free motion covers what parts them.
 *
 * @param reach Size of the prop, at which a turn is read as a distance.
 */
export function contactMisfit(
  site: IAutoMovieTransform, cited: IAutoMovieTransform, free: IAutoMoviePropRelationFreedom | undefined,
  reach: number,
): { place: number; turn: number } {
  const { translation, rotation } = compose(invertFrame(cited), site);
  const away: IAutoMovieVector3 = { ...translation };
  if (free) {
    const { least, most } = free.slide ?? { least: 0, most: 0 };
    const along: number = away[free.axis];
    away[free.axis] = along - Math.min(most, Math.max(least, along));
  }
  const axes: IAutoMovieVector3[] = (["x", "y", "z"] as const)
    .filter((axis) => !free?.turn || axis === free.axis)
    .map((axis) => ({ x: 0, y: 0, z: 0, [axis]: 1 }));
  const turn: number = Math.max(
    ...axes.map((axis) => distance(rotateVector(rotation, axis), axis)),
  );
  return { place: length(away), turn: turn * reach };
}
