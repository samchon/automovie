import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { Swing } from "./Swing";

/**
 * The closed form of `x'' + 2 ζ ω x' + ω² x = 0` for any damping.
 *
 * With `s` the answer to a speed of 1 it is `x₀ (s' + 2 ζ ω s) + v₀ s`. Below a damping of 1 `s`
 * is a sine that dies away, at 1 it is `t e^(-ωt)`, and above it the difference of two decays
 * over the difference of their rates. There the slow rate follows from the product of both, so
 * that no digits are lost.
 *
 * @param omega Radians per second without damping.
 */
export function prepareSwing(
  omega: number,
  damping: number,
  start: number,
  speed: number,
): Swing {
  const { exp } = AutoMovieGeometryMath;
  if (damping > 1) {
    const fast: number = omega *
      (damping +
      Math.sqrt((damping - 1) * (damping + 1)));
    const slow: number = (omega * omega) / fast;
    return (seconds) => {
      const gap: number = (fast - slow) * seconds;
      // Four terms of the series, whose fifth is below 1e-14 of the first here.
      const mean: number = gap < 1e-3
        ? 1 - gap / 2 + (gap * gap) / 6 - (gap * gap * gap) / 24
        : (1 - exp(-gap)) / gap;
      const late: number = exp(-slow * seconds);
      const answer: number = late * seconds * mean;
      if (speed === 0)
        return [
          start * (late + slow * answer),
          -omega * omega * start * answer,
        ];
      const early: number = exp(-fast * seconds);
      return [
        start * (late + slow * answer) + speed * answer,
        speed * (early - slow * answer) - omega * omega * start * answer,
      ];
    };
  }
  const swinging: number = omega * Math.sqrt((1 - damping) * (1 + damping));
  const dying: number = damping * omega;
  const trig: Float64Array = new Float64Array(2);
  return (seconds) => {
    const size: number = exp(-dying * seconds);
    const angle: number = swinging * seconds;
    let even: number;
    let answer: number;
    if (angle === 0) {
      even = size;
      answer = size * seconds;
    } else {
      AutoMovieGeometryBinary64Operations.writeSineCosine(angle, trig, 0);
      even = size * trig[1]!;
      answer = (size * trig[0]!) / swinging;
    }
    return [
      start * (even + dying * answer) + speed * answer,
      speed * (even - dying * answer) - omega * omega * start * answer,
    ];
  };
}
