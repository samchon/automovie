import type { IAutoMovieHumanBodyAnatomy } from "@automovie/interface";

import type { HumanSexPair } from "../HumanSexPair";

/**
 * Body measures that the survey of `HUMAN_MEASURE_TABLE` did not take. A person who does
 * not state one has the value of the row, for a woman and a man. Where the row names
 * another measure, the value is a share of it. A new such measure is one row.
 *
 * - `wristSkinBreadth`, `wristDepth`: the axes of the ellipse that has the girth of the wrist
 *   and the circularity of Perry et al. 2021 (Front. Robot. AI 8:576783) over stylion, 0.674.
 *   Its girth is 2.6545 breadths. They scanned six subjects and gave the axes as shares of the
 *   forearm, which no wrist follows: a thick forearm would ask for a wrist longer round than
 *   the person's own tape. The bony breadth of the wrist is another measure, which the survey
 *   table has.
 * - `kyphoticAngle`, `lordoticAngle`: degrees, the means of surface topography in
 *   Bioengineering 2022 (PMC9774435) Table 4: 50.1 (SD 8.2) and 49.6 (8.6), 44.0 (8.5) and
 *   34.9 (7.3).
 * - `craniovertebralAngle`: degrees, the rise of the line from cervicale to tragion in
 *   natural standing (Raine and Twomey 1997, Arch. Phys. Med. Rehabil. 78:1215-1223).
 * - `hipForward`: the hip joint's centre forward of the ankles' midpoint, negative behind. 62 mm on
 *   136 adults who stood on a force plate (Hasegawa et al. 2017, J. Anat. 230:619, PMC5382592).
 *   Four of five surveyed groups stand between 45 and 64. PMC7576756 stands against them, with 9
 *   behind the ankle in natural and 3 before it in straight standing on 50 adults.
 * - `cervicaleForward`: the skin at cervicale forward of the same midpoint. ESTIMATE, 90 mm behind
 *   the hip joint, by two ways. On the skin of 584 adults C7 lies 19 before S2 on a plumb line, and
 *   the hip about 110 before the skin over the sacrum. On the bones of young adults C7 lies 12
 *   behind the hind corner of S1 (PMC9520046), that corner 20 to 30 behind the hip and the skin 50
 *   behind the bone, which gives 80 to 92.
 */
export const HUMAN_BODY_RELATIONS = {
  wristSkinBreadth: { of: "wristCircumference", value: both(1 / 2.6545) },
  wristDepth: { of: "wristCircumference", value: both(0.674 / 2.6545) },
  kyphoticAngle: { of: null, value: [50.1, 49.6] },
  lordoticAngle: { of: null, value: [44.0, 34.9] },
  craniovertebralAngle: { of: null, value: both(48.9) },
  hipForward: { of: "stature", value: both(0.0376) },
  cervicaleForward: { of: "stature", value: both(-0.017) },
} as const satisfies Partial<Record<keyof IAutoMovieHumanBodyAnatomy, IRelation>>;

/** One value for both sexes. */
function both(value: number): HumanSexPair<number> {
  return [value, value];
}

interface IRelation {
  /** Surveyed measure of which the value is a share, or `null` for a value by itself. */
  readonly of: "stature" | "wristCircumference" | null;
  readonly value: HumanSexPair<number>;
}
