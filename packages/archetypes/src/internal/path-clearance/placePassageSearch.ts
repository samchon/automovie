import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * A hull carried by a plan's placement at a second, projected onto the floor.
 */
export function placePassageSearch(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  points: readonly IAutoMovieVector3[],
  seconds: number,
): IAutoMovieVector3[] {
  const state: AutoMovieArchetypeTrajectory.IState = plan.at(seconds);
  const origin: IAutoMovieVector3 = state.placement.translation;
  return points.map((point: IAutoMovieVector3): IAutoMovieVector3 => {
    const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      point,
    );
    return { x: origin.x + turned.x, y: 0, z: origin.z + turned.z };
  });
}
