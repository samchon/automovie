import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Place the population/frame-transfer proxy once, without skin feedback.
 * Source: Campbell et al. (2009), doi:10.1016/j.jbiomech.2009.03.039.
 * The generic offset uses the publication's physical units. Its acromial
 * marker triad is unavailable here. The forward axis and frontal chord
 * substitute for its long and short bars, so this is a population estimate.
 * Physical publication millimetres receive calibration scale exactly once.
 * The frontal chord must point outward and have nonzero length; malformed
 * frames are refused rather than replaced by a world-axis fallback.
 *
 * @param acromion Authored left acromial point, calibration mm; not measured AcrLR.
 * @param neck The left side's internal neck-overlap support, calibration mm; not measured Acr2.
 * @param scale Calibration millimetres per physical publication millimetre.
 * @returns The left joint's centre, calibration mm; no skin input is read.
 */
export function humanShoulderJointOf(
  acromion: readonly number[],
  neck: readonly number[],
  scale: number,
): AutoMovieVector3Tuple {
  if (
    acromion.length !== 3 ||
    neck.length !== 3 ||
    scale <= 0
  )
    throw new Error(
      "Shoulder generic transfer needs three-coordinate points and positive calibration scale",
    );
  const forward: number = acromion[0]!;
  const height: number = acromion[1]!;
  // The publication's shoulder is a right one, so the left is reflected on the way in and out.
  const lateral: number = -acromion[2]!;
  const dy: number = height - neck[1]!;
  const dz: number = lateral + neck[2]!;
  const length: number = AutoMovieGeometryMath.hypot(dy, dz);
  if (dz >= 0)
    throw new Error(
      "Shoulder frontal chord must point outward from the internal neck overlap",
    );
  const y: AutoMovieVector3Tuple = [0, -dz / length, dy / length];
  const z: AutoMovieVector3Tuple = [0, -y[2], y[1]];
  return [
    forward + scale * 12,
    height + scale * (-49 * y[1] + 6 * z[1]),
    -(lateral + scale * (-49 * y[2] + 6 * z[2])),
  ];
}
