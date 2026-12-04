import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";

import { sampled } from "./sampled";

export function stationManoeuvreArchetype(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  offset: IAutoMovieVector3,
  from: number,
  to: number,
  step: number,
): AutoMovieArchetypeTrajectory.ISample[] {
  return sampled(from, to, step, (u: number): IAutoMovieVector3 => {
    const state: AutoMovieArchetypeTrajectory.IState = plan.at(
      from + (to - from) * u,
    );
    const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      offset,
    );
    const root: IAutoMovieVector3 = state.placement.translation;
    return { x: root.x + turned.x, y: root.y, z: root.z + turned.z };
  });
}
