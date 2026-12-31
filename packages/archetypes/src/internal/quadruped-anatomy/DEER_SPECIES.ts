import { scaled } from "../authored-measures/scaled";
import { CAPRINE_JOINT_ANGLES } from "./CAPRINE_JOINT_ANGLES";
import { DEER_COHORTS_MEASURES } from "./DEER_COHORTS_MEASURES";
import { DEER_COHORTS_SKELETONS } from "./DEER_COHORTS_SKELETONS";
import { DEER_COLORS } from "./DEER_COLORS";
import { DOG_JOINTS } from "./DOG_JOINTS";
import type { DeerCohortsName } from "./DeerCohortsName";
import type { IQuadrupedSpecies } from "./IQuadrupedSpecies";
import { bendQuadrupedJoints } from "./bendQuadrupedJoints";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";
import { tableQuadrupedCohorts } from "./tableQuadrupedCohorts";

/** What neither study measured, estimated as shares of the height at the withers. */
const AUTHORED = {
  digit: 0.11,
  neck: 0.34,
  neckRadius: 0.06,
  tail: 0.1,
} as const;

/**
 * A coarse adult Boso sika.
 *
 * Nobody measured a deer's joints. Its shoulder, elbow, carpus, stifle and tarsus
 * borrow a goat's, `CAPRINE_JOINT_ANGLES`, and the others a dog's.
 *
 * The 1995 study reports October body means for males age 4+ (mass n = 25, other
 * dimensions n = 27) and females age 2+ (mass n = 46, other dimensions n = 51).
 * The 1997 one measures the skulls and limbs of other animals: males age 5+
 * (skull n = 25, limbs n = 6) and females age 5+ (skull n = 60, limbs n = 7).
 * These share a species and geographic population, not paired individuals, age
 * cutoffs or sample dates. Ratios of the two studies' means define the body, not
 * measured individual allometry.
 *
 * The fourth limb bars, the neck, the short tail, the skin's radii, the standing
 * directions and the colours are estimates. The head's dimensions describe the
 * cleaned skull; using them for a coarse capsule does not recover soft tissue.
 *
 * @reference [Ochiai and Asada 1995, Chiba 3(2):223-232](http://www.chiba-muse.or.jp/NATURAL/cms/wp-content/uploads/2024/01/journal_03-2_11ochiai.pdf):
 *   Tables 1 and 3, sika deer body measurements.
 * @reference [Ochiai and Asada 1997, Chiba 4(2):159-172](http://www.chiba-muse.or.jp/NATURAL/cms/wp-content/uploads/2024/01/journal_04-2_12ochiai.pdf):
 *   Tables 3 and 7, sika deer body measurements.
 */
export const DEER_SPECIES: IQuadrupedSpecies<DeerCohortsName> = {
  family: "deer",
  name: "Boso sika",
  joints: bendQuadrupedJoints(DOG_JOINTS, CAPRINE_JOINT_ANGLES),
  cohorts: tableQuadrupedCohorts(
    DEER_COHORTS_MEASURES,
    ({ withers, girth, body, mass }, cohort) => {
      const bone = DEER_COHORTS_SKELETONS[cohort];
      const digit = scaled<never>(AUTHORED.digit, withers);
      return {
        withers,
        girth,
        bareMass: mass,
        body: buildQuadrupedBodyProfile({
          measures: {
            withers,
            body,
            neck: scaled<never>(AUTHORED.neck, withers),
            neckRadius: scaled(AUTHORED.neckRadius, withers),
            head: bone.head,
            headRadius: scaled(0.5, bone.headWidth),
            tail: scaled<never>(AUTHORED.tail, withers),
          },
          fore: [...bone.fore, digit],
          hind: [...bone.hind, digit],
          construction: {
            withersRadius: 0.045,
            pelvisRun: 0.15,
            neckRootDrop: 0.1,
            neckPitch: 45,
            headPitch: 35,
            tailPitch: 55,
            tailRadius: 0.009,
            tailDock: 0.5,
            inset: 0.2,
            forePitch: [-25, 10, 0, 0],
            hindPitch: [35, -35, 0, 0],
            barRadii: [0.035, 0.022, 0.014, 0.019],
          },
          colors: DEER_COLORS,
        }),
      };
    },
  ),
};
