import { GAITED_COHORT_HEIGHT } from "../GAITED_COHORT_HEIGHT";
import type { IAutoMovieGaitTable } from "@automovie/interface";
import { AutoMovieArchetypeEquineGait } from "../../../animals/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedGait } from "../../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeEquineGaitedProfile } from "../../../animals/AutoMovieArchetypeEquineGaitedProfile";

/** A breed's table: the ordinary horse's, with its ambling gait explicit-only. */
export function tableEquineGaitedProfileArchetype(breed: AutoMovieArchetypeEquineGaitedProfile.Breed): AutoMovieArchetypeQuadrupedGait.ITable {
  const [name, entry] = GAITS[breed];
  return {
    ...AutoMovieArchetypeEquineGait.TABLE,
    explicit: [...(AutoMovieArchetypeEquineGait.TABLE.explicit ?? []), name],
    gaits: { ...AutoMovieArchetypeEquineGait.TABLE.gaits, [name]: entry },
  };
}

/*
   * The reduction of the cohort's clocks to the table's reference height.
   */
const REDUCE: number = Math.sqrt(
  GAITED_COHORT_HEIGHT / AutoMovieArchetypeEquineGait.REFERENCE,
);

/*
   * Running walk (Tennessee Walking Horse): the literature's 2.7 to 4.5 m/s,
   * strides of 0.75 to 0.68 s and hind duty factors 0.58 to 0.52, paired slow
   * with long; the fore stance 0.91 of the hind's (author data); lateral
   * advanced placement 0.222 (author mean). No suspension.
   */
const RUNNING_WALK: AutoMovieArchetypeQuadrupedGait.IGait = gait(0.222, [
  row(2.7, 0.75, 0.58, 0.91),
  row(4.5, 0.68, 0.52, 0.91),
]);

/*
   * Rack (racking horse, fast rack): the authors' mean stride 0.53 s, hind duty
   * factor 0.48 and fore-to-hind stance 0.93, at both ends of the fast rack's
   * 3.9 to 7.6 m/s, provisional pairing; lateral advanced placement 0.212
   * (author mean). No four-limb suspension.
   */
const RACK: AutoMovieArchetypeQuadrupedGait.IGait = gait(0.212, [
  row(3.9, 0.53, 0.48, 0.93),
  row(7.6, 0.53, 0.48, 0.93),
]);

/*
   * Fox trot (Missouri Fox Trotter): stride 0.62 s and fore-to-hind stance 0.86
   * (author data, Table S7) over the discussion's 3.0 to 3.7 m/s; lateral
   * advanced placement 0.384, diagonal couplets. The hind duty factor 0.623 is
   * derived: the supports' mean limb count, 2 x 0.628 diagonal + 3 x 0.344
   * tripedal + 1 x 0.028 single, equals twice the fore and hind duty factors'
   * sum.
   */
const FOX_TROT: AutoMovieArchetypeQuadrupedGait.IGait = gait(0.384, [
  row(3.0, 0.62, 0.623, 0.86),
  row(3.7, 0.62, 0.623, 0.86),
]);

/*
   * Paso llano (Peruvian Paso): two measured horses, Table S2: 2.93 m/s, hind
   * stance 0.565 of the stride and fore 0.84 of the hind; 3.42 m/s, stride 0.57
   * s, hind 0.553 and fore 0.89; the first horse's stride is the authors' 0.58
   * s mean. Lateral advanced placement 0.231, the two horses' mean. No
   * suspension.
   */
const PASO_LLANO: AutoMovieArchetypeQuadrupedGait.IGait = gait(0.231, [
  row(2.93, 0.58, 0.565, 0.84),
  row(3.42, 0.57, 0.553, 0.89),
]);

/*
   * Each breed's gait name and gait.
   */
const GAITS: Readonly<
  Record<
    AutoMovieArchetypeEquineGaitedProfile.Breed,
    readonly [
      AutoMovieArchetypeQuadrupedGait.Gait,
      AutoMovieArchetypeQuadrupedGait.IGait,
    ]
  >
> = {
  walking: ["runningWalk", RUNNING_WALK],
  racking: ["rack", RACK],
  foxTrotter: ["foxTrot", FOX_TROT],
  peruvian: ["pasoLlano", PASO_LLANO],
  pasoFino: ["pasoCorto", FOX_TROT],
};

/*
   * A lateral-sequence stepping gait with the walk's carriage, from its lateral
   * advanced placement.
   */
function gait(
  lateral: number,
  rows: readonly IAutoMovieGaitTable.IRow[],
): AutoMovieArchetypeQuadrupedGait.IGait {
  const phases: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, number>
  > = {
    leftFore: 0,
    rightFore: 0.5,
    leftHind: 1 - lateral,
    rightHind: 0.5 - lateral,
  };
  return { ...AutoMovieArchetypeEquineGait.TABLE.gaits.walk!, phases, rows };
}

/*
   * A row from a speed, a stride, the hind duty factor and the fore stance's
   * share of the hind's, reduced to the reference height.
   */
function row(
  speed: number,
  stride: number,
  hindDuty: number,
  foreShare: number,
): IAutoMovieGaitTable.IRow {
  return {
    speed: speed / REDUCE,
    stride: stride / REDUCE,
    deviation: 0,
    stance: (stride * hindDuty * foreShare) / REDUCE,
    hindStance: (stride * hindDuty) / REDUCE,
  };
}
