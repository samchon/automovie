

/**
 * Bind the sinusoidal stance from Heck and Uylings (2011), "A jump forwards
 * with mathematics and physics", section "Hopping upward".
 *
 * With compression c, gravity g and frequency ω, solve c'' + ω²c = g
 * from c(0) = 0 and c'(0) = speed. Takeoff is the first return to c = 0.
 */
export function prepareVerticalHopStance(
  stiffnessPerMass: number,
  speed: number,
  gravity: number,
): prepareVerticalHopStance.IVerticalHopStance {
  const omega: number = Math.sqrt(stiffnessPerMass);
  const deflection: number = gravity / stiffnessPerMass;
  const amplitude: number = Math.hypot(deflection, speed / omega);
  const halfPhase: number = Math.PI - Math.atan2(speed, gravity / omega);
  const halfOmega: number = omega / 2;
  const rate: number = omega * amplitude;
  return {
    end: halfPhase / halfOmega,
    compression: deflection + amplitude,
    compressionAt(sinceTouchdown: number, untilTakeoff: number): number {
      // The difference of two cosines factored at the zero-compression ends.
      return (
        amplitude *
        (2 *
          Math.sin(halfOmega * sinceTouchdown) *
          Math.sin(halfOmega * untilTakeoff))
      );
    },
    velocityAt(sinceTouchdown: number, untilTakeoff: number): number {
      return rate * Math.sin(halfOmega * (sinceTouchdown - untilTakeoff));
    },
  };
}

export namespace prepareVerticalHopStance {
  /** One reusable spring stance on the clock starting at touchdown. */
  export interface IVerticalHopStance {
    /** Relative second at takeoff. */
    end: number;

    /** Maximum shortening from rest length in metres. */
    compression: number;

    /** Spring shortening at an interior second of the placed stance. */
    compressionAt(sinceTouchdown: number, untilTakeoff: number): number;

    /** World Y velocity at an interior second of the placed stance. */
    velocityAt(sinceTouchdown: number, untilTakeoff: number): number;
  }
}
