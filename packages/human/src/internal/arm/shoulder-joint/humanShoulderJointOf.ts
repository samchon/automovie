import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanShoulderJoint,
} from "@automovie/interface";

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
 * @param acromion Authored sided acromial point, calibration mm; not measured AcrLR.
 * @param neck Same side's internal neck-overlap support, calibration mm; not measured Acr2.
 * @param scale Calibration millimetres per physical publication millimetre.
 * @param side Left+1 or right-1; the canonical-right frame is built before reflecting the result.
 * @returns Generated centre, canonical-right axes and downward measuring projection; no skin input is read.
 */
export function humanShoulderJointOf(
  acromion: readonly number[],
  neck: readonly number[],
  scale: number,
  side: 1 | -1 = 1,
): IAutoMovieHumanShoulderJoint.IPlacement {
  if (
    acromion.length !== 3 ||
    neck.length !== 3 ||
    !(scale > 0 && Number.isFinite(scale)) ||
    (side !== 1 && side !== -1)
  )
    throw new Error(
      "Shoulder generic transfer needs three-coordinate points and positive calibration scale",
    );
  const forward: number = acromion[0]!;
  const height: number = acromion[1]!;
  const lateral: number = -side * acromion[2]!;
  const dy: number = height - neck[1]!;
  const dz: number = lateral + side * neck[2]!;
  const length: number = Math.hypot(dy, dz);
  if (!(dz < 0 && Number.isFinite(length)))
    throw new Error(
      "Shoulder frontal chord must point outward from the internal neck overlap",
    );
  const x: AutoMovieVector3Tuple = [1, 0, 0];
  const y: AutoMovieVector3Tuple = [0, -dz / length, dy / length];
  const z: AutoMovieVector3Tuple = [0, -y[2], y[1]];
  const centre: AutoMovieVector3Tuple = [
    forward + scale * 12,
    height + scale * (-49 * y[1] + 6 * z[1]),
    -side * (lateral + scale * (-49 * y[2] + 6 * z[2])),
  ];
  const projection: number = height - centre[1];
  if (!Number.isFinite(centre[0]) || !Number.isFinite(centre[1]) ||
      !Number.isFinite(centre[2]) || !Number.isFinite(projection))
    throw new Error("Shoulder centre and measuring projection must be finite");
  return { centre, axes: [x, y, z], projection };
}
