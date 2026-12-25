import type { IAutoMovieHumanBodyAnatomy } from "@automovie/interface";

import type { HumanSexPair } from "../HumanSexPair";

/**
 * Body measures that the survey of `HUMAN_MEASURE_TABLE` did not take. A person who does
 * not state one has the value of the row, for a woman and a man. Where the row names
 * another measure, the value is a share of it. A new such measure is one row.
 *
 * - `wristSkinBreadth`, `wristDepth`: twice the half axes of Perry et al. 2021 (Front.
 *   Robot. AI 8:576783, Table 3, supination) at the distal end of the radiale-to-stylion
 *   run, `x = 1`. They scanned six subjects and taped the forearm at the elbow crease. The
 *   bony breadth of the wrist is another measure, which the survey table has.
 * - `kyphoticAngle`, `lordoticAngle`: degrees, the means of surface topography in
 *   Bioengineering 2022 (PMC9774435) Table 4: 50.1 (SD 8.2) and 49.6 (8.6), 44.0 (8.5) and
 *   34.9 (7.3).
 * - `craniovertebralAngle`: degrees, the rise of the line from cervicale to tragion in
 *   natural standing (Raine and Twomey 1997, Arch. Phys. Med. Rehabil. 78:1215-1223).
 * - `hipForward`: the hip joint's centre forward of the ankles' midpoint, negative behind.
 *   ESTIMATE: the mean of two bodies, the average young woman and man of MakeHuman,
 *   between the joints that its rig states.
 * - `cervicaleForward`: the skin at cervicale forward of the same midpoint. ESTIMATE: on
 *   the same two bodies, the hindmost skin of the midline at the height of the neck's joint.
 *
 * @reference [MPFB2](https://github.com/makehumancommunity/mpfb2): the two bodies and the
 *   joints of their rig
 */
export const HUMAN_BODY_RELATIONS = {
  wristSkinBreadth: { of: "forearmCircumference", value: both(2 * (0.1713 - 0.199 - 0.0535 + 0.1922)) },
  wristDepth: { of: "forearmCircumference", value: both(2 * (0.3329 - 0.5798 + 0.2068 + 0.1156)) },
  kyphoticAngle: { of: null, value: [50.1, 49.6] },
  lordoticAngle: { of: null, value: [44.0, 34.9] },
  craniovertebralAngle: { of: null, value: both(48.9) },
  hipForward: { of: "stature", value: both(-0.0106) },
  cervicaleForward: { of: "stature", value: both(-0.0304) },
} as const satisfies Partial<Record<keyof IAutoMovieHumanBodyAnatomy, IRelation>>;

/** One value for both sexes. */
function both(value: number): HumanSexPair<number> {
  return [value, value];
}

interface IRelation {
  /** Surveyed measure of which the value is a share, or `null` for a value by itself. */
  readonly of: "stature" | "forearmCircumference" | null;
  readonly value: HumanSexPair<number>;
}
