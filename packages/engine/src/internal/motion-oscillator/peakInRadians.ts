import { hyperbolic } from "./hyperbolic";

/**
 * The turning point in units of inverse angular frequency.
 *
 * The unit-release solution gives tan(ωdt) = ωd/(ζω) below critical damping
 * and tanh(ωht) = ωh/(ζω) above it (Franklin, Powell and Workman, 3rd ed.,
 * ch. 6). For the latter, cosh(ωht) = ζ and sinh(ωht) = ωh/ω.
 */
export function peakInRadians(zeta: number): number {
  if (zeta < 1) {
    const damped: number = Math.sqrt((1 - zeta) * (1 + zeta));
    return Math.atan2(damped, zeta) / damped;
  }
  if (zeta === 1) return 1;
  const split: number = hyperbolic(zeta);
  return Math.asinh(split) / split;
}
