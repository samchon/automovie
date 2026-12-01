import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { fitHumanDigits } from "../../posture/internal/fitHumanDigits";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import type { resolvePianoScoreVoicing } from "./resolvePianoScoreVoicing";

/*
 * Fit a voicing's digits from the arms already placed at a scored boundary. An
 * undepressed fit supplies the resting shape for transport. At each checked
 * chord boundary every digit must reach from the same fitted wrist.
 * Parameter body: The seated performer's rig.
 * Parameter voicing: The scored targets and their common hand shape.
 * Returns: From the pose with both arm goals fitted at the boundary and whether
 * the keys are at the bottom of their travel, the fitted angles of this hand.
 */
export function prepareFitPianoScoreContact(
  body: IAutoMovieMotionHumanBody,
  voicing: resolvePianoScoreVoicing.Voicing,
): (
  arms: IAutoMoviePose,
  down: boolean,
) => IAutoMovieMotionHumanPosture["joints"] {
  const { notes, shape } = voicing;
  // The digits' goals at the top of their travel and at the bottom.
  function prepareGoals(
    index: 0 | 1,
  ): NonNullable<IAutoMovieMotionHumanPosture["digits"]> {
    const goals: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
    for (const note of notes)
      goals[note.digit] = {
        point: note.points[index],
        normal: note.normal,
        surface: "tip",
        contact: true,
      };
    return goals;
  }
  const top: NonNullable<IAutoMovieMotionHumanPosture["digits"]> =
    prepareGoals(0);
  const bottom: NonNullable<IAutoMovieMotionHumanPosture["digits"]> =
    prepareGoals(1);
  return (
    arms: IAutoMoviePose,
    down: boolean,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const fingering: IAutoMoviePose = {
      ...arms,
      joints: arms.joints.map(
        (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
          const angles: readonly [number, number, number] | undefined =
            shape[joint.bone];
          return angles === undefined
            ? joint
            : {
                ...joint,
                flexion: angles[0],
                abduction: angles[1],
                twist: angles[2],
              };
        },
      ),
    };
    const goals: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = down
      ? bottom
      : top;
    const fitted: IAutoMoviePose = fitHumanDigits(
      body,
      AutoMovieEngineKinematics.clampPose(fingering, body.skeleton),
      goals,
    );
    if (notes.length > 1) {
      const bones: IAutoMovieResolvedBones = poseBones(body, fitted);
      for (const { score, digit } of notes) {
        const goal: IAutoMovieHumanDigitGoal = goals[digit]!;
        const tip: IAutoMovieVector3 = HumanHand.frame(
          body,
          bones,
          score.hand,
          `${score.digit}Tip` as IAutoMovieMotionHumanHand.DigitSurface,
        ).point;
        const miss: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(tip, goal.point),
        );
        if (miss > PIANO_CONTACT_TOLERANCE)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "notes.key",
            value: score.key,
            reason: `${digit} misses ${score.key} by ${miss.toFixed(4)} m from the shared wrist`,
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: PIANO_CONTACT_TOLERANCE,
              unit: "m",
            },
            fix: "use a narrower chord or change the fingering or bench placement",
          });
      }
    }

    const out: IAutoMovieMotionHumanPosture["joints"] = { ...shape };
    for (const joint of fitted.joints)
      if (notes.some(({ digit }): boolean => joint.bone.startsWith(digit)))
        out[joint.bone] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
    return out;
  };
}

/*
 * Provisional 5 mm polygon-rig margin used by the piano score contact spec.
 */
const PIANO_CONTACT_TOLERANCE: number = 0.005;
