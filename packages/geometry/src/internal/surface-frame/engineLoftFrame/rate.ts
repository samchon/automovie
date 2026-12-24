
import { apply } from "./apply";
import { logarithm } from "./logarithm";
import { matrix } from "./matrix";
import { multiply } from "./multiply";
import { transpose } from "./transpose";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";

/**
 * World angular velocity of the constant turn between two frames.
 *
 * It is the rotation vector of `Ra^T Rb` in world axes over the station span,
 * in radians per station unit.
 */
export function rate(
  a: IAutoMovieLoftSectionFrame,
  b: IAutoMovieLoftSectionFrame,
  span: number,
): [number, number, number] {
  const Ra: number[][] = matrix(a);
  const phi: [number, number, number] = logarithm(
    multiply(transpose(Ra), matrix(b)),
  );
  const w: [number, number, number] = apply(Ra, phi);
  return [w[0] / span, w[1] / span, w[2] / span];
}
