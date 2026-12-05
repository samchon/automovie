import type { ICourseSample } from "./ICourseSample";

/** Differentiate the point on the swing circle using the pendulum equation. */
export function preparePendulumFrame(
  arm: number,
  omegaSquared: number,
): (theta: number, rate: number) => ICourseSample {
  return (theta: number, rate: number): ICourseSample => {
    const sine: number = Math.sin(theta);
    const cosine: number = Math.cos(theta);
    const angularAcceleration: number = -omegaSquared * sine;
    const radial: number = arm * rate * rate;
    const tangent: number = arm * angularAcceleration;
    const speed: number = arm * rate;
    return {
      x: arm * sine,
      y: -arm * cosine,
      vx: speed * cosine,
      vy: speed * sine,
      ax: tangent * cosine - radial * sine,
      ay: tangent * sine + radial * cosine,
    };
  };
}
