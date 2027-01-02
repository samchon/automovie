import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";
import type { IAutoMovieStagingVelocity } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFrameScene } from "./IFrameScene";

const RADIAN: number = Math.PI / 180;

/**
 * Give a placed frame its velocity from the velocities of the links that move it.
 *
 * @returns `null` when one that moves it has none.
 */
export function moveFrame(
  links: IFrameScene["links"],
  { sources, given }: Pick<AutoMovieGeometryFrameRuleOperations.IFramePlace, "sources" | "given">,
): Required<IAutoMovieStagingVelocity> | null {
  if (given === null || (sources.length && links[sources[0]!.body]!.velocities === null))
    return null;
  const moved: Float64Array = sources.length === 0 ? given : given.slice();
  const twist: Float64Array = sources.length === 0
    ? given
    : new Float64Array(6);
  for (const { body, link, matrix } of sources) {
    const { velocities }: AutoMovieKinematicsTreeSweep.ISweep = links[body]!;
    if (velocities === null || link < 0) return null;
    for (let axis: number = 0; axis < 6; ++axis)
      twist[axis] = velocities[6 * link +
      axis]! * (axis < 3 ? 1 : RADIAN);
    for (let row: number = 0; row < 6; ++row)
      for (let column: number = 0; column < 6; ++column)
        moved[row] = moved[row]! + matrix[6 * row +
        column]! * twist[column]!;
  }
  return {
    linear: { x: moved[0]!, y: moved[1]!, z: moved[2]! },
    angular: {
      x: moved[3]! / RADIAN,
      y: moved[4]! / RADIAN,
      z: moved[5]! / RADIAN,
    },
  };
}
