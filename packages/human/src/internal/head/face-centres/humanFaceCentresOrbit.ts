import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";
import { HUMAN_FACE_PRIORS_PUBLISHED } from "../face-priors/HUMAN_FACE_PRIORS_PUBLISHED";

/**
 * Signed dividing surface for the orbital region: an anterior elliptic cylinder
 * about the eye frame's forward axis with semi-axes `breadthMm / 2` along Z and
 * `heightMm / 2` along Y, clipped to the anterior half-space `x >= 0`.
 *
 * Basis: `Derived` first-order elliptic-cylinder signed field `(rho - 1) * sqrt(a b)`
 * with injectable orbital dimensions (`Source` default: Van der Walt & Oettle
 * 2025 bony orbital margin breadth 40.5 mm and height 37.3 mm).
 */
export function humanFaceCentresOrbit(
  frame: IAutoMovieHumanSegmentFrame,
  breadthMm: number = HUMAN_FACE_PRIORS_PUBLISHED.orbitBreadthMm,
  heightMm: number = HUMAN_FACE_PRIORS_PUBLISHED.orbitHeightMm,
): (point: AutoMovieVector3Tuple) => number {
  if (!(breadthMm > 0 && heightMm > 0))
    throw new Error("orbital dividing surface requires positive breadth and height");
  const a: number = breadthMm / 2;
  const b: number = heightMm / 2;
  const scale: number = Math.sqrt(a * b);
  return (point: AutoMovieVector3Tuple): number => {
    const q: AutoMovieVector3Tuple = humanSegmentFrameToLocal(frame, point);
    return Math.max((Math.hypot(q[2] / a, q[1] / b) - 1) * scale, -q[0]);
  };
}
