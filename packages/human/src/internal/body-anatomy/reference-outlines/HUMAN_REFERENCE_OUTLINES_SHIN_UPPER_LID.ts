/**
 * Shin et al. 2025, PLOS One e0316714, S3 Appendix's executed cubic matrices
 * P2 (female) and P1 (male), not its inconsistent example prose. Points are
 * [temporal-to-nasal, superior] in photo-scale mm about the pupil; a 12 mm
 * corneal diameter supplies scale. Endpoints span the medial commissure to
 * lateral canthus, not an unoccluded 3D en-ex measurement. Sex assignment is
 * inferred by matching the published widths and peaks.
 * `head/AutoMovieHumanHeadEyeParts` maps the chord and its residual to the
 * supplied 3D endpoint chord and pupil-aligned margin separation; this is
 * upper margin only, not an absolute pupil-elevation measurement. Its
 * normalized source parameter is Bezier t: mapped values and first/ second
 * jets declare that same cubic, not a sparse natural-spline refit. Final loft
 * interpolation and the separate AP/lower paths remain distinct. Source and
 * limitations: `docs/sources/shin-2025-upper-eyelid-contour.md`.
 */
export const HUMAN_REFERENCE_OUTLINES_SHIN_UPPER_LID: Readonly<
  Record<
    "female" | "male",
    readonly [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ]
  >
> = {
  female: [
    [-12.77, -0.405],
    [-3.345, 9.527],
    [8.919, 3.497],
    [12.061, -4.764],
  ],
  male: [
    [-12.869, -0.972],
    [-7.529, 5.598],
    [7.375, 6.139],
    [12.382, -4.274],
  ],
};
