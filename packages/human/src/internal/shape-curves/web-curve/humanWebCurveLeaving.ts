import type { AutoMovieVector3Tuple, IAutoMovieArcLengthJet } from "@automovie/interface";
import { HumanWebCurveH } from "./HumanWebCurveH";
import { humanSeamPublish } from "../../seam/seam/humanSeamPublish";


/**
 * A station curve's jet at a chain's end ring from three samples a step `H`
 * apart going in: the one-sided three-point first and second derivatives,
 * published by arclength. `sense` -1 reads the curve leaving the ring
 * outward (a parent), 1 entering it (a child).
 */
export function humanWebCurveLeaving(
  on: AutoMovieVector3Tuple,
  inner: AutoMovieVector3Tuple,
  deep: AutoMovieVector3Tuple,
  sense: number,
): IAutoMovieArcLengthJet {
  const d1: AutoMovieVector3Tuple = [0, 1, 2].map(
    (k: number): number =>
      (sense * (-3 * on[k]! + 4 * inner[k]! - deep[k]!)) / (2 * HumanWebCurveH),
  ) as AutoMovieVector3Tuple;
  const d2: AutoMovieVector3Tuple = [0, 1, 2].map(
    (k: number): number => (on[k]! - 2 * inner[k]! + deep[k]!) / (HumanWebCurveH * HumanWebCurveH),
  ) as AutoMovieVector3Tuple;
  return humanSeamPublish(on, d1, d2);
}
