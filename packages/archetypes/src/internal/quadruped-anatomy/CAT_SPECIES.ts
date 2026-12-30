import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { CAT_COLORS } from "./CAT_COLORS";
import { DOG_JOINTS } from "./DOG_JOINTS";
import { FELINE_JOINT_ANGLES } from "./FELINE_JOINT_ANGLES";
import type { IQuadrupedSpecies } from "./IQuadrupedSpecies";
import { bendQuadrupedJoints } from "./bendQuadrupedJoints";
import { buildQuadrupedBodyProfile } from "./buildQuadrupedBodyProfile";

/** Height at the withers, metres, of Poradowski et al. */
const WITHERS: number = 0.2709;

/** The head from the snout to the first neck vertebra, metres. */
const HEAD: number = 0.1258;

/** The neck's bar, metres; an estimate. */
const NECK: number = 0.07;

/**
 * A coarse adult domestic cat, assembled from separate samples of males.
 *
 * Its shoulder, elbow, carpus, stifle and tarsus bend as `FELINE_JOINT_ANGLES`
 * tells. The other joints borrow a dog's.
 *
 * Poradowski et al. provide the height at the withers and the proximal limb
 * lengths. Madrigal-Valverde et al. report the bare mass in Section 2.2 and the
 * tape landmarks in Section 2.4 and Table 6 for a separate crossbred sample.
 * Section 2.4 defines the snout-to-S3 measure as head plus body: its 55.77 cm and
 * the tail's 27.38 cm sum to the reported 83.15 cm total. The body is what
 * the head and the estimated neck leave of the first. The compiler takes the
 * head's radius from its tape circumference, as if it were round. Distal bars,
 * stance, ears, the other radii, the tail's carriage and the colours are estimates.
 *
 * @reference [Poradowski et al. 2024](https://doi.org/10.3390/vetsci11110522):
 *   domestic cat cohort body measurements.
 * @reference [Madrigal-Valverde et al. 2025](https://doi.org/10.3390/ani15152191):
 *   domestic cat cohort body measurements.
 */
export const CAT_SPECIES: IQuadrupedSpecies<"adult"> = {
  family: "cat",
  name: "Adult domestic cat",
  joints: bendQuadrupedJoints(DOG_JOINTS, FELINE_JOINT_ANGLES),
  cohorts: {
    adult: {
      withers: WITHERS,
      girth: 0.3254,
      girths: { head: 0.2304 },
      bareMass: 4.5,
      body: buildQuadrupedBodyProfile({
        measures: {
          withers: WITHERS,
          body: difference<never>(difference(0.5577, HEAD), NECK),
          neck: NECK,
          neckRadius: 0.035,
          neckBlend: 0.028,
          head: HEAD,
          headRadius: quantity("headRadius"),
          tail: 0.2738,
        },
        fore: [0.1039, 0.1007, 0.032, 0.018],
        hind: [0.1127, 0.1165, 0.043, 0.018],
        construction: {
          withersRadius: 0.08,
          pelvisRun: 0.13,
          neckRootDrop: 0.09,
          neckPitch: 32,
          headPitch: 12,
          tailPitch: 20,
          tailRadius: 0.04,
          tailDock: 0.55,
          inset: 0.32,
          // Estimated whole degrees that stand the shoulder joints inside the
          // trunk's barrel, near its back.
          forePitch: [-31, 19, -10, 8],
          hindPitch: [38, -38, 13, 8],
          barRadii: [0.072, 0.05, 0.036, 0.047],
        },
        ears: {
          length: { operator: "/", left: 0.04, right: WITHERS },
          width: { operator: "/", left: 0.029, right: WITHERS },
          plateThickness: { operator: "/", left: 0.006, right: WITHERS },
          direction: { x: 0.25, y: 1, z: 0.06 },
        },
        colors: CAT_COLORS,
      }),
    },
  },
};
