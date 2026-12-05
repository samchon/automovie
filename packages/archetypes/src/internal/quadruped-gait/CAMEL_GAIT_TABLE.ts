import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { CAMEL_COHORTS_MEASURES } from "../quadruped-anatomy/CAMEL_COHORTS_MEASURES";
import { CAMEL_COHORTS_DEFAULT } from "../quadruped-anatomy/CAMEL_COHORTS_DEFAULT";
import { CamelGaitData } from "./CamelGaitData";

/*
 * A provisional dromedary walk from an observed Bactrian walking point.
 *
 * Catavitello, Ivanenko and Lacquaniti (2018), eLife 7:e38190, Table 1 and
 * Figure 2–figure supplement 2 source data B/C/D, observed two Bactrian camels
 * at 1.08 m/s, with ten hindlimb and seven forelimb strides. This is lateral
 * walking with separated same-side contacts, not a running pace.
 * https://doi.org/10.7554/eLife.38190
 * https://cdn.elifesciences.org/articles/38190/elife-38190-fig2-figsupp2-data1-v2.zip
 *
 * The readme identifies stride seconds (D), stance percentages (C), and fore
 * touchdown delays relative to the camera-facing hindlimb (B). Values were
 * selected by the Camelusbactrianus row name, not by a shared row index.
 * Multiplying the reported mean period by each reported fraction constructs a
 * representative clock; it is not a newly measured mean stance duration. The
 * source averages strides then animals. Its published tables provide no stride
 * SD, so zero deviation is an authored deterministic variation choice.
 *
 * Map the camera-facing side to model left, rebase its fore touchdown to zero
 * and retain both measured fore phases. The opposite hind touchdown uses an
 * authored half-cycle symmetry assumption, not a measured phase. Transfer from
 * Bactrian camels to the Mauritanian dromedary reference is provisional.
 * Absolute scaling preserves the measured clock. Horse fold, clearance, bob and
 * top-joint follow are construction proxies; neck nod is authored zero. The
 * dromedary's running pace needs its own clock and coincident lateral contacts;
 * this table declares only the observed walking point and supplies no invented
 * pace/trot interval.
 */
/**
 * One measured walking point; the remaining camel gait clocks are not
 * measured here.
 */
export const CAMEL_GAIT_TABLE: AutoMovieArchetypeQuadrupedGait.ITable = {
  limbs: AutoMovieArchetypeQuadrupedGait.LIMBS,
  order: ["walk"],
  gaits: {
    walk: {
      ...AutoMovieArchetypeEquineGait.TABLE.gaits.walk!,
      nod: { range: 0, timing: "support" },
      phases: {
        leftFore: 0,
        rightFore:
          CamelGaitData.OPPOSITE_FORE_PHASE - CamelGaitData.FORE_PHASE,
        leftHind: 1 - CamelGaitData.FORE_PHASE,
        rightHind: 0.5 - CamelGaitData.FORE_PHASE,
      },
      rows: [
        {
          speed: 1.08,
          stride: CamelGaitData.STRIDE,
          deviation: 0,
          stance: CamelGaitData.STRIDE * CamelGaitData.FORE_DUTY,
          hindStance: CamelGaitData.STRIDE * CamelGaitData.HIND_DUTY,
        },
      ],
    },
  },
  reference: CAMEL_COHORTS_MEASURES[CAMEL_COHORTS_DEFAULT].withers,
  scaling: "absolute",
  hysteresis: 0,
  follow: AutoMovieArchetypeEquineGait.FOLLOW,
};
