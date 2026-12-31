import { writeSineCosine } from "../../binary64/binary64Operations";
import { smootherstepClamped } from "../../unit-step/smootherstepClamped";
import { GAUSS } from "./GAUSS";

/** Greatest product of a turn's angle in radians and the share of the turn that one panel takes. */
const PHASE: number = 1.4;

/**
 * Integrate the cosine and sine of a turn's angle over an arclength from its start.
 *
 * The truncation is below 1e-13 of the length read. The path is C2 in its
 * arclength, so places read by different panels must agree to rounding. The bound
 * is a tenth of the 1e-12 of a figure's reach within which `weldDistance` takes two
 * places for one.
 *
 * A panel takes a share `h` of the turn. Its ten points miss the integral of `f` by
 * at most `h^21 (10!)^4 / (21 (20!)^3)` times the greatest 20th derivative. For
 * `f = exp(i angle s(u))` Cauchy's estimate on a disc of radius `R` about each place
 * bounds that derivative by `20! exp(|angle| B) / R^20`, where `B` bounds the
 * imaginary part of the quintic step `s` on the disc. With `u = 1/2 + w + i v`,
 *
 * `Im s = v (30 w^4 - (15 + 60 v^2) w^2 + 15/8 + 5 v^2 + 6 v^4)`,
 *
 * which is convex in `w^2`, so its extremes follow from the ends of
 * `|w| <= 1/2 + sqrt(R^2 - v^2)` and its vertex. They give `B <= 3.52 R` for
 * `R <= 0.45`. At `R = 1.8 h` the error is below
 * `1.4e-12 * 1.8^-20 * exp(6.34 |angle| h)` of the panel. A share of at most a
 * quarter keeps `R <= 0.45`, and `|angle| h <= 1.4` keeps the error below 8e-14.
 */
export function integrateTurnRotation(
  angle: number,
  half: number,
  length: number,
): readonly [cosine: number, sine: number] {
  // The angle no longer changes past the turn, so its whole length is the most to divide.
  const share: number = Math.min(1, Math.abs(length) / (2 * half));
  const panels: number = Math.max(
    1,
    Math.ceil(share * Math.max(4, Math.abs(angle) / PHASE)),
  );
  const width: number = length / panels;
  const pair: Float64Array = new Float64Array(2);
  let cosine: number = 0;
  let sine: number = 0;
  for (let panel: number = 0; panel < panels; ++panel)
    for (const [node, weight] of GAUSS) {
      const travelled: number = width * (panel + (node + 1) / 2);
      writeSineCosine(angle * smootherstepClamped(travelled / (2 * half)), pair, 0);
      cosine += pair[1]! * weight;
      sine += pair[0]! * weight;
    }
  return [(cosine * width) / 2, (sine * width) / 2];
}
