import { AutoMovieEngineEllipticFunctions } from "../../math/AutoMovieEngineEllipticFunctions";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";

import type { ICoursePhase } from "./ICoursePhase";
import { resolveSwingEndpointPhase } from "./resolveSwingEndpointPhase";
import type { ICourseSample } from "./ICourseSample";
import { preparePendulumFrame } from "./preparePendulumFrame";

/**
 * Prepare a symmetric pendulum arc from its endpoint speed and angle.
 *
 * With zero endpoint speed, the endpoint phase is the turning point K(m).
 * Otherwise invert the requested endpoint angle on the forward arc.
 * NIST DLMF 22.19.2, 22.19.3 and 22.17 give libration and reciprocal modulus.
 */
export function prepareSwing(
  arm: number,
  angle: number,
  incomingRate: number,
): ICoursePhase {
  const omegaSquared: number = AutoMovieEngineGravity.STANDARD / arm;
  const omega: number = Math.sqrt(omegaSquared);
  const halfSine: number = Math.sin(angle / 2);
  const energy: number = halfSine ** 2 + (incomingRate / (2 * omega)) ** 2;
  const startsAtRest: boolean = incomingRate === 0;
  const k: number = startsAtRest ? halfSine : Math.sqrt(Math.min(1, energy));
  const parameter: number = Math.min(energy, 1 / energy);
  const phaseRate: number = omega * Math.sqrt(Math.max(1, energy));
  const jacobi: (u: number) => AutoMovieEngineEllipticFunctions.IJacobi =
    AutoMovieEngineEllipticFunctions.prepareJacobi(parameter);
  const halfPhase: number = startsAtRest
    ? AutoMovieEngineEllipticFunctions.firstKind(1 - parameter)
    : resolveSwingEndpointPhase(
        arm,
        parameter,
        Math.min(1, halfSine / k),
        jacobi,
      );
  const end: number = (2 * halfPhase) / phaseRate;
  const fromAngle: (theta: number, rate: number) => ICourseSample =
    preparePendulumFrame(arm, omegaSquared);
  const ready: ICourseSample = fromAngle(-angle, incomingRate);
  const angularScale: number = 2 * k * phaseRate;
  const librates: boolean = energy <= 1;
  return {
    end,
    at: (t: number): ICourseSample => {
      if (t === 0) return ready;
      const sample: AutoMovieEngineEllipticFunctions.IJacobi = jacobi(
        t * phaseRate - halfPhase,
      );
      const theta: number = 2 * Math.asin(k * sample.sn);
      const rate: number = angularScale * (librates ? sample.cn : sample.dn);
      return fromAngle(theta, rate);
    },
  };
}
