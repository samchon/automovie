import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";
import { HUMAN_F1_FACE_PRIORS_ORBIT_BREADTH_MM } from "../f1-face-priors/HUMAN_F1_FACE_PRIORS_ORBIT_BREADTH_MM";
import { HUMAN_F1_FACE_PRIORS_ORBIT_HEIGHT_MM } from "../f1-face-priors/HUMAN_F1_FACE_PRIORS_ORBIT_HEIGHT_MM";
import { humanSegmentFrameToLocal } from "../../kinematics/segment-frame/humanSegmentFrameToLocal";

/**
 * The orbit's dividing surface: the elliptic cylinder about an eye's forward axis with semi-axes half the orbit's breadth along Z and
 * half its height along Y, ahead of the globe's centre only: the cylinder runs on through the head, and the skin behind the centre's
 * plane is never the eye's. The measure is the greater of `(rho - 1) sqrt(a b)`, `rho` the point's elliptic radius, and the distance
 * behind that plane: negative inside, where the skin is the eye's.
 */
export function humanF1FaceCentresOrbit(frame: IAutoMovieHumanSegmentFrame, breadth: number = HUMAN_F1_FACE_PRIORS_ORBIT_BREADTH_MM, height: number = HUMAN_F1_FACE_PRIORS_ORBIT_HEIGHT_MM): (p: AutoMovieVector3Tuple) => number {
  const a: number = breadth / 2;
  const b: number = height / 2;
  return (p: AutoMovieVector3Tuple): number => {
    const q: AutoMovieVector3Tuple = humanSegmentFrameToLocal(
      frame,
      p,
    );
    return Math.max(
      (Math.hypot(q[2] / a, q[1] / b) - 1) * Math.sqrt(a * b),
      -q[0],
    );
  };
}
