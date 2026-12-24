import { AutoMovieGeometryMath as M } from "@automovie/geometry";
/**
 * A chord has slope p sin(t) + q cos(t). The derivative of the
 * difference of the two arctangents vanishes at a cubic in tan(t).
 * Test both signs of tan and its reciprocal to cover every phase.
 * A half-turn negates the deflection, so one extremum bounds both sides.
 */
export function transverseJointReach(
  behind: ITransverseChord,
  ahead: ITransverseChord,
): number {
  const p1: number = behind.sin;
  const q1: number = behind.cos;
  const p0: number = ahead.sin;
  const q0: number = ahead.cos;
  // Ascending coefficients of the derivative numerator.
  const f0: number = p1 * (1 + q0 * q0) - p0 * (1 + q1 * q1);
  const f1 = 2 * p1 * p0 * (q0 - q1) - q1 * (1 + q0 * q0) + q0 * (1 + q1 * q1);
  const f2 = p1 * (1 + p0 * p0) - p0 * (1 + p1 * p1) + 2 * q0 * q1 * (p1 - p0);
  const f3: number = q0 * (1 + p1 * p1) - q1 * (1 + p0 * p0);
  const phases: number[] = [0, Math.PI / 2];
  for (const u of M.polynomialUnitRoots([f0, f1, f2, f3]))
    phases.push(Math.atan(u));
  for (const u of M.polynomialUnitRoots([f0, -f1, f2, -f3]))
    phases.push(Math.atan(-u));
  for (const u of M.polynomialUnitRoots([f3, f2, f1, f0]))
    if (u > 0) phases.push(Math.atan(1 / u));
  for (const u of M.polynomialUnitRoots([-f3, f2, -f1, f0]))
    if (u > 0) phases.push(Math.atan(-1 / u));
  let reach: number = 0;
  for (const theta of phases) {
    const sine: number = Math.sin(theta);
    const cosine: number = Math.cos(theta);
    reach = Math.max(
      reach,
      Math.abs(
        Math.atan(p1 * sine + q1 * cosine) - Math.atan(p0 * sine + q0 * cosine),
      ),
    );
  }
  return reach;
}

interface ITransverseChord {
  sin: number;
  cos: number;
}
