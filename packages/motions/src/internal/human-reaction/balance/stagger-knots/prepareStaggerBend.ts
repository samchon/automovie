import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  prepareHumanBalanceCentre,
} from "../../../balance-reading/prepareHumanBalanceCentre";
import {
  prepareHumanTrunkPosePivot,
} from "../../../../compose/internal/prepareHumanTrunkPosePivot";
import { HUMAN_POSTURE_KNEE } from "../../../../posture/internal/HUMAN_POSTURE_KNEE";
import { prepareLowerHumanPosture } from "../../../../posture/internal/prepareLowerHumanPosture";
import { prepareStrikingLegGoals } from "../../../striking-legs/prepareStrikingLegGoals";
import { readStrikingEntryFeet } from "../../../striking-target/readStrikingEntryFeet";
import { STAGGER_REFERENCE_ANGLE } from "../stagger-bounds/STAGGER_REFERENCE_ANGLE";

/*
 * The body readings a stagger's legs and trunk share (`StaggerFeet`,
 * `staggerAdmission`, `stagger`): the trunk's shift of the centre of mass, the
 * knee's hint and the share of a swing a foot rises in.
 */
/**
 * The centre of mass's shift per sine of the trunk's tilt about the hips, on
 * the entry's feet: the posture tilted `REFERENCE` degrees in pitch and in
 * roll (`humanTrunkPosePivot`) and its centre of mass read
 * (`humanBalanceCentre`).
 * Parameter body: The body.
 * Parameter entry: The posture the push meets.
 * Parameter centreOf: The body's prepared mass-centre reader.
 * Returns: The horizontal shift per sine of the pitch and of the roll,
 * metres.
 */
export function prepareStaggerBend(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMovieMotionHumanActionContext["entry"],
  centreOf: ReturnType<typeof prepareHumanBalanceCentre>,
): Record<BendingEntryResult, IAutoMovieVector3> {
  const pivot: ReturnType<typeof prepareHumanTrunkPosePivot> =
    prepareHumanTrunkPosePivot(body);
  const lower: ReturnType<ReturnType<typeof prepareLowerHumanPosture>> =
    prepareLowerHumanPosture(body)(HUMAN_POSTURE_KNEE);
  const standing: IAutoMovieMotionHumanPosture = {
    ...entry.posture,
    limbs: {
      ...entry.posture.limbs,
      ...prepareStrikingLegGoals(body, readStrikingEntryFeet(entry))(),
    },
  };
  const upright: IAutoMovieVector3 = centreOf(standing);
  const sine: number = Math.sin((STAGGER_REFERENCE_ANGLE * Math.PI) / 180);
  function shift(more: IBendingShiftMore): IAutoMovieVector3 {
    const tilted: IAutoMovieMotionHumanPosture = pivot(standing, more);
    const centre: IAutoMovieVector3 = centreOf({
      ...tilted,
      root: lower(tilted).root,
    });
    return {
      x: (centre.x - upright.x) / sine,
      y: 0,
      z: (centre.z - upright.z) / sine,
    };
  }
  return {
    pitch: shift({ pitch: STAGGER_REFERENCE_ANGLE, roll: 0 }),
    roll: shift({ pitch: 0, roll: STAGGER_REFERENCE_ANGLE }),
  };
}

/*
 * The record of `IBendingShiftMore`'s site.
 */
type IBendingShiftMore = {
  pitch: number;
  roll: number;
};

/*
 * The alternatives of `BendingEntryResult`'s site.
 */
type BendingEntryResult = "pitch" | "roll";
