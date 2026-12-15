import type { AutoMovieCoreMotionBallistic } from "../../motion/trajectory/AutoMovieCoreMotionBallistic";

/** Return an owned sample of a prepared boundary state. */
export function copyFlightBoundary(
  state: AutoMovieCoreMotionBallistic.IFlightLegState,
  hold: boolean,
): AutoMovieCoreMotionBallistic.IFlightLegState {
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
