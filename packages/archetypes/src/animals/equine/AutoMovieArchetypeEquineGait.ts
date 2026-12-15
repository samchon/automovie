import type { IAutoMovieGaitTable } from "@automovie/interface";

import { EQUINE_GAIT_BOB } from "../../internal/equine-animation-data/EQUINE_GAIT_BOB";
import { EQUINE_GAIT_FOLD } from "../../internal/equine-animation-data/EQUINE_GAIT_FOLD";
import { EQUINE_GAIT_FOLLOW } from "../../internal/equine-animation-data/EQUINE_GAIT_FOLLOW";
import { EQUINE_GAIT_FROUDE } from "../../internal/equine-animation-data/EQUINE_GAIT_FROUDE";
import { EQUINE_GAIT_GAITS } from "../../internal/equine-animation-data/EQUINE_GAIT_GAITS";
import { EQUINE_GAIT_GALLOP } from "../../internal/equine-animation-data/EQUINE_GAIT_GALLOP";
import { EQUINE_GAIT_HYSTERESIS } from "../../internal/equine-animation-data/EQUINE_GAIT_HYSTERESIS";
import { EQUINE_GAIT_LIFT } from "../../internal/equine-animation-data/EQUINE_GAIT_LIFT";
import { EQUINE_GAIT_NOD } from "../../internal/equine-animation-data/EQUINE_GAIT_NOD";
import { EQUINE_GAIT_PHASES } from "../../internal/equine-animation-data/EQUINE_GAIT_PHASES";
import { EQUINE_GAIT_REFERENCE } from "../../internal/equine-animation-data/EQUINE_GAIT_REFERENCE";
import { EQUINE_GAIT_ROWS } from "../../internal/equine-animation-data/EQUINE_GAIT_ROWS";
import { EQUINE_GAIT_TABLE } from "../../internal/equine-animation-data/EQUINE_GAIT_TABLE";
import { EQUINE_GAIT_WARMBLOOD } from "../../internal/equine-animation-data/EQUINE_GAIT_WARMBLOOD";
import type { AutoMovieArchetypeQuadrupedBody } from "../domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../domestic/AutoMovieArchetypeQuadrupedGait";

/**
 * The horse's gaits as measured: the stride and stance times by speed, the
 * footfalls, the change points, and the ranges the ride poses the trunk, the
 * head and the limbs with, gathered into the horse's gait table, `TABLE`.
 *
 * The timing is from Robilliard, Pfau and Wilson 2007, Gait characterisation
 * and classification in horses, J Exp Biol 210:187
 * (https://journals.biologists.com/jeb/article/210/2/187/17107/Gait-characterisation-and-classification-in-horses):
 * stride time and left-fore stance time by speed (Tables 2 and 3), the order of
 * footfalls (Table 1) and the fore and hind phase ratios (Table 4). Its eight
 * horses were Icelandic, about 1.4 m at the withers; warmbloods of 1.6 m stride
 * about 15 % slower at the same speed (Back, Schamhardt and Barneveld 1996, Vet
 * Q 18:79: 1.09 s at a 1.6 m/s walk, 0.67 s at a 4.0 m/s trot). For a horse of
 * another height the rows are scaled by dynamic similarity
 * (`AutoMovieArchetypeQuadrupedGait.scale`), which closes about half of the gap
 * to those warmblood figures: provisional.
 */
export namespace AutoMovieArchetypeEquineGait {
  /** The four measured equine gaits represented by this table. */
  export type Gait = "walk" | "trot" | "canter" | "gallop";

  /** Every gait of the horse, slowest first. */
  export const GAITS: readonly Gait[] = EQUINE_GAIT_GAITS;

  /**
   * The measured rows by gait, in order of speed (Robilliard et al. 2007,
   * Tables 2 and 3; the canter and gallop rows are the left and right lead rows
   * the paper could be read at).
   */
  export const ROWS: Readonly<
    Record<Gait, readonly IAutoMovieGaitTable.IRow[]>
  > = EQUINE_GAIT_ROWS;

  /**
   * When each hoof lands, as a fraction of the stride from the left fore's
   * landing.
   *
   * The walk is the lateral sequence left hind, left fore, right hind, right
   * fore with the pairs half a stride apart (Table 4: fore and hind ratios
   * 0.50); the quarter-stride lag from a hind hoof to the fore hoof of its side
   * is the even four-beat walk's, which the paper does not give as a number.
   * The trot lands diagonal pairs together. The left canter lands right hind,
   * then right fore with left hind, then left fore (fore ratio 0.73, hind ratio
   * 0.32). The left transverse gallop lands right hind, left hind, right fore,
   * left fore (fore ratio 0.78, hind ratio 0.29); the lag from the hind pair to
   * the fore pair is not in the paper, and is set so the right hind lands 0.05
   * of a stride after the left fore lifts off at the gallop's longest measured
   * duty factor of 0.37, the suspension that makes the gait a gallop: an
   * estimate.
   */
  export const PHASES: Readonly<
    Record<Gait, Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, number>>>
  > = EQUINE_GAIT_PHASES;

  /**
   * The height at the withers of the horses the rows were measured on, metres:
   * Icelandic horses, 1.38 m (range 1.30 to 1.43) in Jensen et al. 2019, Acta
   * Vet Scand 61, Table 2
   * (https://www.ebi.ac.uk/europepmc/webservices/rest/PMC6933663/fullTextXML).
   * Robilliard et al. do not report their own horses' height, so this is
   * another sample of the breed: provisional.
   */
  export const REFERENCE: number = EQUINE_GAIT_REFERENCE;

  /**
   * The Froude number at which horses change from walk to trot: 0.35, speed
   * squared over gravity times leg length, across nine horses of 90 to 720 kg
   * and legs of 0.7 to 1.4 m changing at 1.6 to 2.3 m/s (Griffin, Kram, Wickler
   * and Hoyt 2004, J Exp Biol 207:4215, abstract,
   * https://journals.biologists.com/jeb/article/207/24/4215/2679/Biomechanical-and-energetic-determinants-of-the).
   * The change point is the square root of this times gravity times the leg's
   * length. The paper's Methods, which name the landmark its leg length was
   * measured to, could not be read (the article page shows the abstract only,
   * the journal's PDF refused the fetch, and searches for a copy found none);
   * the hip joint's height from the ground (`AutoMovieArchetypeEquine.rig`)
   * stands for it, a provisional choice consistent with the paper's figures:
   * its 1.4 m for its 720 kg horse against 1.29 m at the hip of the 718 kg,
   * 1.80 m warmblood the bands allow.
   */
  export const FROUDE: number = EQUINE_GAIT_FROUDE;

  /**
   * The trot-gallop transition speed as it scales with body mass, the canter
   * being the gallop's slow form: `speed` at `mass` times the mass ratio to
   * `exponent`. Heglund and Taylor 1988 (J Exp Biol 138:301,
   * https://doi.org/10.1242/jeb.138.1.301), as a summary of the paper reads
   * (https://www.originalwisdom.com/wp-content/uploads/bsk-pdf-manager/2019/10/Heglund-and-Taylor_1988_Speed-and-stride-frequency-and-energy-cost-per-stride-how-do-they-change-with-body-size-and-gait.pdf):
   * "Transition speed rose with body mass to the power 0.216; stride frequency
   * there fell with body mass to the power -0.150." and "A 30 g mouse began to
   * gallop at 0.8 m/s, a 170 kg pony at 5 m/s." The coefficient of the paper's
   * Table 2 is unread (the journal's PDF refused the fetch and the summary
   * gives no table), so the pony's point anchors the power law; the same page
   * notes the paper's horse masses are given inconsistently.
   * `AutoMovieArchetypeHorseRide.ride`'s spec checks that the speed falls
   * inside the trot's and the canter's measured ranges.
   */
  export const GALLOP: Readonly<IGallop> = EQUINE_GAIT_GALLOP;

  /**
   * How far past a change point the speed must go before the gait changes,
   * metres per second at the measured horses' height, scaled with the gait's
   * speeds. A gap is needed at all because a speed at a change point wavers,
   * and without one the gait would flicker between its two gaits every stride.
   * A provisional value: no measured difference between a horse's up and down
   * changes was found (searches for gait transition hysteresis in horses found
   * Griffin et al. 2004's speed steps, upward only; a 2013 quadruped
   * simulation, arXiv 1310.7568, reporting hysteresis without a horse's
   * measure; and Nauwelaerts et al.'s acceleration study, read at its abstract
   * only). Twice the 0.1 m/s a steady speed wavers by in the hysteresis spec.
   */
  export const HYSTERESIS: number = EQUINE_GAIT_HYSTERESIS;

  /**
   * The head's pitch range in a stride, degrees, by gait: 9 at walk, 5 at trot
   * and 10 at canter, the head's pitch displacement relative to space (Dunbar
   * et al. 2008, J Exp Biol 211:3889, Table 1,
   * https://pmc.ncbi.nlm.nih.gov/articles/PMC2768006). The gallop reuses the
   * canter's; no measured value was found. Dunbar et al. time the nod to the
   * footfalls: at the walk the head and neck pitch on the trunk as one, nose-up
   * in the latter part of each forelimb's support (`support`); at the canter
   * retraction, nose-up, begins at the leading forelimb's touchdown (`lead`),
   * and the gallop is timed as the canter; at the trot the head bobs slightly
   * as the body rises and falls (pitch "so small as to be insignificant" in
   * their Fig. 9B), and its nose-down as the trunk sinks (`bob`) is a
   * provisional reading of that sentence.
   */
  export const NOD: Readonly<Record<Gait, number>> = EQUINE_GAIT_NOD;

  /**
   * The withers' height of the warmbloods whose trunk's rise and fall `BOB`
   * reads, metres: "Nineteen Warmblood riding horses (11 mares, 8 geldings, age
   * 10 ± 4.2 years, withers height 165.5 ± 7.0 cm)" (Rhodin et al. 2022,
   * Animals 12:3053, Section 2.1,
   * https://www.ebi.ac.uk/europepmc/webservices/rest/PMC9657284/fullTextXML).
   */
  export const WARMBLOOD: number = EQUINE_GAIT_WARMBLOOD;

  /**
   * How far the trunk rises and falls in a stride, as a fraction of the height
   * at the withers: the withers' vertical range of warmbloods, 33.4 mm at walk
   * and 92.2 mm at trot (Rhodin et al. 2022, Tables 2 and 3, the same paper),
   * over their `WARMBLOOD` height, so an animal of another height rises and
   * falls in proportion, as dynamic similarity scales every length: a
   * derivation. The same paper's Icelandic horses rise 46.8 mm at trot at 1.41
   * m, less than the warmbloods' share, so the share is the warmbloods' and not
   * every breed's. The canter and the gallop reuse the trot's; no measured
   * value was found.
   */
  export const BOB: Readonly<Record<Gait, number>> = EQUINE_GAIT_BOB;

  /**
   * The peak fold of the carpus and of the hock in the swing, degrees, at the
   * walk and at the trot: the joints' ranges in Back, Schamhardt and Barneveld
   * 1996, Vet Q 18:79, Tables 1 and 2
   * (https://www.tandfonline.com/doi/pdf/10.1080/01652176.1996.9694699). The
   * canter and the gallop reuse the trot's.
   */
  export const FOLD: Readonly<IFold> = EQUINE_GAIT_FOLD;

  /**
   * How high a swinging hoof rises at the middle of its swing, fore and hind,
   * as a fraction of the height at the withers, at the walk and at the faster
   * gaits. At the trot, the peak hoof heights of eight horses trotting on level
   * ground, 13.8 cm fore and 10.8 cm hind (Brown, Stubbs, Kaiser, Lavagnino and
   * Clayton 2015, Equine Vet J 2015, abstract read at Europe PMC, PMID
   * 24593249), over their 142.3 cm at the withers (Clayton, Stubbs and
   * Lavagnino 2015, Equine Vet J 47:113, Materials and methods, the same
   * horses), so the model's horse of another height lifts in proportion: a
   * derivation. The canter and the gallop reuse the trot's, no measured value
   * having been found. The walk's 0.03 is a named estimate: no level-ground
   * walk hoof height was read (searched: the SLU forward-walk study, its
   * figures not reachable; the 2001 hindlimb walk kinematics, joint angles
   * only; the Kentucky walk-lameness hoof study, no heights in its abstract;
   * Animals 2025 15:2376 and Stutz et al. 2018, both refused).
   */
  export const LIFT: Readonly<ILift> = EQUINE_GAIT_LIFT;

  /**
   * The share of a hoof's fore-and-aft travel that its top joint follows, fore
   * and hind: the shoulder joint's travel under a scapula of 0.311 of the
   * withers height (Matsuura et al. 2008) turning through 19.4 degrees, and the
   * hip joint's under the pelvis's 8.2 degrees (Back et al. 1996), each over
   * the 1.1 m a hoof travels in stance; derived, not measured.
   */
  export const FOLLOW: Readonly<IFollow> = EQUINE_GAIT_FOLLOW;

  /**
   * The horse's gait table: walk to trot at `FROUDE`, trot to canter at
   * `GALLOP` for the horse's mass, and canter to gallop at the middle of the
   * two gaits' overlapping measured ranges, provisional for want of a measured
   * change. Passage and piaffe are explicit-only and collected out of the trot.
   * Passage lands each hind 0.03 of a stride before its diagonal fore, the 30
   * ms positive diagonal advanced placement over a stride near one second
   * (Weishaupt et al. 2009 and Holmström et al. 1994, as Clayton and Hobbs 2019
   * report them); piaffe lands the diagonals together, the limb phase 0.5 of
   * the Olympic horses in Clayton 1997. The rein-back, explicit-only and the
   * table's backward gait, lands each diagonal pair together, the rearward
   * two-beat without suspension of the FEI Dressage Judging Manual (2024), on
   * the walk's clock rows and carriage: provisional, as no measured rein-back
   * clock was found. Nine horses walking backward in hand (Jobst, Zsoldos and
   * Licka, Vet J 306:106202, 2024) placed their hooves wider of the midline and
   * moved the trunk through a larger vertical range than walking forward.
   */
  export const TABLE: AutoMovieArchetypeQuadrupedGait.ITable = EQUINE_GAIT_TABLE;

  /** The `GALLOP`. */
  export interface IGallop {
    /** The transition speed at `mass`, metres per second. */
    speed: number;

    /** The body mass the speed is anchored at, kilograms. */
    mass: number;

    /** The power of the mass ratio the speed scales with. */
    exponent: number;
  }

  /** The `FOLD`. */
  export interface IFold {
    /** The carpus's peak swing fold at walk and trot, degrees. */
    fore: readonly [number, number];

    /** The hock's peak swing fold at walk and trot, degrees. */
    hind: readonly [number, number];
  }

  /** The `LIFT`. */
  export interface ILift {
    /**
     * A fore hoof's mid-swing rise at the walk and at the faster gaits, as a
     * fraction of the height at the withers.
     */
    fore: readonly [number, number];

    /**
     * A hind hoof's mid-swing rise at the walk and at the faster gaits, as a
     * fraction of the height at the withers.
     */
    hind: readonly [number, number];
  }

  /** The `FOLLOW`. */
  export interface IFollow {
    /** The share of a fore hoof's fore-and-aft travel the shoulder follows. */
    fore: number;

    /** The share of a hind hoof's fore-and-aft travel the hip follows. */
    hind: number;
  }
}
