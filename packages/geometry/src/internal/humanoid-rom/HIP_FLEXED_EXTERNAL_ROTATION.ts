import type { IAutoMovieFlexedCeiling } from "@automovie/interface";

/*
 * A hip's external-rotation ceiling flexed: 45 degrees with the hip straight
 * (the `twist` interval's own) rising to 73 with the hip flexed 90, the upper
 * normative bound in Ore, Nasic and Riad 2020 (Heliyon 6(8):e04713, Table 2,
 * n = 74: goniometric mean 58.9 +/- 7.1 deg -> mean + 2 SD = 73.1 deg; 3D
 * motion analysis mean 62.5 +/- 7.5 deg -> mean + 1.4 SD = 73.0 deg), matching
 * how `HIP_FLEXED_ABDUCTION` uses the upper normative ceiling rather than the
 * population mean. It lies within the healthy cross-legged sitting range
 * measured at 37.6–81.7 deg (median 62.0 deg; figure-four median 55.2 deg) in
 * Ganokroj et al. 2021 (BMC Musculoskeletal Disorders 22:618, Table 3).
 */
export const HIP_FLEXED_EXTERNAL_ROTATION: IAutoMovieFlexedCeiling = {
  flexion: 90,
  max: 73,
};
