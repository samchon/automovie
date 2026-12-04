import { AutoMovieEngineQuaternion } from "@automovie/engine";

import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";

/**
 * A trajectory placement rolled about the direction the vehicle faces, for a
 * vehicle that leans.
 */
export function bankedTrajectoryArchetype(state: AutoMovieArchetypeTrajectory.IState, degrees: number): IAutoMovieTransform {
  return {
    translation: { ...state.placement.translation },
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        state.placement.rotation,
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
          -degrees,
        ),
      ),
    ),
    scale: { ...AutoMovieArchetypeFrame.UNIT },
  };
}
