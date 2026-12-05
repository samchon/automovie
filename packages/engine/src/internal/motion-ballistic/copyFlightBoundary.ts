import type { AutoMovieEngineMotionBallistic } from "../../motion/AutoMovieEngineMotionBallistic";

/** Return an owned sample of a prepared boundary state. */
export function copyFlightBoundary(
  state: AutoMovieEngineMotionBallistic.IFlightLegState,
  hold: boolean,
): AutoMovieEngineMotionBallistic.IFlightLegState {
  return {
    position: { ...state.position },
    velocity: hold ? { x: 0, y: 0, z: 0 } : { ...state.velocity },
    ...(state.rotation === undefined
      ? {}
      : { rotation: { ...state.rotation } }),
    ...(state.angularVelocity === undefined
      ? {}
      : {
          angularVelocity: hold
            ? { x: 0, y: 0, z: 0 }
            : { ...state.angularVelocity },
        }),
  };
}
