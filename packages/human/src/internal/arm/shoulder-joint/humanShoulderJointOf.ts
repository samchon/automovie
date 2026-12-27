import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Centre of the left shoulder joint under its acromion.
 *
 * ESTIMATE: Campbell et al. give (12, −49, 6) mm in the local frame of a marker
 * triad on the acromion of the right shoulder, with a mean error of 12 mm.
 * We take the first two components along the standing person's forward and
 * vertical axes and scale them with stature. The neck slope does not locate the joint.
 *
 * ESTIMATE: 16 mm inside, square to the median, from 11 to 22 by the sources. No source took it on the bones of standing people. Along
 * the shoulder blade the acromion ends 8 mm outside the centre: it covers 0.63 of the way from the glenoid to the edge of the greater
 * tuberosity (https://pmc.ncbi.nlm.nih.gov/articles/PMC9701010), which lies 26 mm outside the centre
 * (https://pmc.ncbi.nlm.nih.gov/articles/PMC9087463). The blade stands turned by 29 degrees and its point 12 behind the centre.
 *
 * @reference Campbell et al. 2009, doi:10.1016/j.jbiomech.2009.03.039.
 *
 * @param acromion Left shoulder point: forward, up and to the left, in millimetres.
 * @param scale Size of the person against the mean adult.
 */
export function humanShoulderJointOf(
  [forward, height, left]: AutoMovieVector3Tuple,
  scale: number,
): AutoMovieVector3Tuple {
  if (scale <= 0)
    throw new RangeError("Shoulder joint placement needs a positive calibration scale.");
  return [forward + 12 * scale, height - 49 * scale, left - 16 * scale];
}
