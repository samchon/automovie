import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/**
 * The ISB joint-coordinate angles of a Z-X-Y Cardan sequence (Grood and Suntay 1983, as ISB writes the hip, knee and ankle in Wu et al.
 * 2002 and the elbow and wrist in Wu et al. 2005): `R = Rz(a) Rx(b) Ry(c)` with a about the parent's Z (flexion), b about the floating
 * axis (adduction or deviation) and c about the child's Y (axial rotation), radians. From the product,
 * `R[2][1] = sin b`, `R[0][1] = -sin a cos b`, `R[1][1] = cos a cos b`, `R[2][0] = -cos b sin c`, `R[2][2] = cos b cos c`.
 */
export function humanSegmentFrameCardanZXY(
  r: AutoMovieMatrix3Tuple,
): IAutoMovieHumanSegmentFrame.CardanZXYResult {
  return [
    Math.atan2(-r[0][1], r[1][1]),
    Math.asin(Math.max(-1, Math.min(1, r[2][1]))),
    Math.atan2(-r[2][0], r[2][2]),
  ];
}
