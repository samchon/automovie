import type { AutoMovieEnginePhysicalAngularMomentumIntegrator } from "../../physics/AutoMovieEnginePhysicalAngularMomentumIntegrator";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { powBinary64 } from "../binary64/binary64Operations";
import { ANGULAR_MOMENTUM_INTEGRATOR_ZULU } from "./ANGULAR_MOMENTUM_INTEGRATOR_ZULU";

/**
 * Prepare one update of the capture-point error integral.
 *
 * Ported from IHMC Open Robotics Software (Apache-2.0), develop:
 * AngularMomentumIntegrator.java update() l.55-88.
 */
export function prepareAdvanceAngularMomentumIntegrator(
  prepared: AutoMovieEnginePhysicalAngularMomentumIntegrator.IPrepareInput,
): (
  input: AutoMovieEnginePhysicalAngularMomentumIntegrator.IInput,
) => AutoMovieEnginePhysicalAngularMomentumIntegrator.IState {
  const gains: AutoMovieEnginePhysicalAngularMomentumIntegrator.IGains = {
    ...ANGULAR_MOMENTUM_INTEGRATOR_ZULU,
    ...prepared.gains,
  };
  const scale: number = prepared.dt * gains.ki;
  const leak: number = powBinary64(gains.leak, prepared.dt);
  const idle: boolean = Math.abs(gains.ki) < 1e-10;
  return (
    input: AutoMovieEnginePhysicalAngularMomentumIntegrator.IInput,
  ): AutoMovieEnginePhysicalAngularMomentumIntegrator.IState => {
    if (
      Math.hypot(input.desiredVelocity.x, input.desiredVelocity.y) >
      gains.threshold
    )
      return { stuck: false, integral: { x: 0, y: 0 } };
    const stuck: boolean =
      Math.hypot(input.velocity.x, input.velocity.y) < gains.threshold
        ? true
        : input.state.stuck;
    if (!(gains.smart && stuck)) return { stuck, integral: { x: 0, y: 0 } };

    // integral <- integral leak^dt + K_i dt error, held within the maximum
    // length (l.71-80).
    let integral: AutoMovieEnginePhysicalPlanarPolygon.IPoint = {
      x: input.state.integral.x * leak + input.error.x * scale,
      y: input.state.integral.y * leak + input.error.y * scale,
    };
    const length: number = Math.hypot(integral.x, integral.y);
    if (length > gains.maximum)
      integral = {
        x: integral.x * (gains.maximum / length),
        y: integral.y * (gains.maximum / length),
      };
    if (idle) integral = { x: 0, y: 0 };
    return { stuck, integral };
  };
}
