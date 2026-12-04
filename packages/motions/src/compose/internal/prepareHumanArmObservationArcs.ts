import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePosedHumanArmClearance } from "../../internal/arm-clearance/HumanArmClearance";
import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { prepareBlendHumanJointBetween } from "../../posture/internal/prepareBlendHumanJointBetween";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import type { IHumanArmObservationArcsRate } from "./IHumanArmObservationArcsRate";
import { humanArmObservationArcSamples } from "./humanArmObservationArcSamples";

/*
 * The elbow's, the wrist's and the middle fingertip's arcs on the joint-space
 * blend from one arm to another, metres, on an actual solved base
 * (`reachingPose`, `longest`), and, when the blend is timed by the
 * minimum-jerk ratio, the elbow's and the wrist's fastest travel a unit of it.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Parameter timed: Whether the blend is timed.
 * Returns: The arcs' reader, at the base pose and the two arms.
 */
export function prepareHumanArmObservationArcs(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  timed: boolean,
): (
  base: IAutoMoviePose,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
) => IHumanArmObservationArcsRate {
  const left: boolean = side === "left";
  const upperBone: AutoMovieHumanoidBone = left
    ? "leftUpperArm"
    : "rightUpperArm";
  const lowerBone: AutoMovieHumanoidBone = left
    ? "leftLowerArm"
    : "rightLowerArm";
  const handBone: AutoMovieHumanoidBone = left ? "leftHand" : "rightHand";
  const tipBone: AutoMovieHumanoidBone = left
    ? "leftMiddleDistal"
    : "rightMiddleDistal";
  const elbow: number = AutoMovieEngineBoneIndex[lowerBone];
  const wrist: number = AutoMovieEngineBoneIndex[handBone];
  const tip: number = AutoMovieEngineBoneIndex[tipBone];
  // Keep the rig's output indices and ancestor demand fixed across the chords.
  const read: IHumanPoseBones = preparePoseBones(body, [
    lowerBone,
    handBone,
    tipBone,
  ]);
  const samples: number = humanArmObservationArcSamples(
    body.rest[AutoMovieEngineBoneIndex[upperBone]]!,
    [body.rest[elbow]!, body.rest[wrist]!, body.rest[tip]!],
  );
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const upperOf: ReturnType<typeof prepareBlendHumanJointBetween> =
    prepareBlendHumanJointBetween(body, upperBone);
  const lowerOf: ReturnType<typeof prepareBlendHumanJointBetween> =
    prepareBlendHumanJointBetween(body, lowerBone);
  const handOf: ReturnType<typeof prepareBlendHumanJointBetween> =
    prepareBlendHumanJointBetween(body, handBone);
  const posed: ReturnType<typeof preparePosedHumanArmClearance> =
    preparePosedHumanArmClearance(side);
  // Each chord's end, the blend's weight there.
  const weights: readonly number[] = Array.from(
    { length: samples },
    (_: unknown, i: number): number => {
      const ratio: number = (i + 1) / samples;
      return timed ? share(ratio) : ratio;
    },
  );
  return (
    base: IAutoMoviePose,
    from: IAutoMovieMotionHumanArmClearance.IArm,
    to: IAutoMovieMotionHumanArmClearance.IArm,
  ): IHumanArmObservationArcsRate => {
    const upper: (weight: number) => readonly [number, number, number] =
      upperOf(from.upper, to.upper);
    const lower: (weight: number) => readonly [number, number, number] =
      lowerOf(from.lower, to.lower);
    const hand: (weight: number) => readonly [number, number, number] =
      handOf(from.hand, to.hand);
    function points(weight: number): IPoints {
      const bones: IAutoMovieResolvedBones = read(
        posed(base, {
          upper: upper(weight),
          lower: lower(weight),
          hand: hand(weight),
        }),
      );
      return {
        elbow: bones[elbow]!.worldPosition,
        wrist: bones[wrist]!.worldPosition,
        tip: bones[tip]!.worldPosition,
      };
    }
    let elbowLength: number = 0;
    let wristLength: number = 0;
    let tipLength: number = 0;
    let peak: number = 0;
    let last: IPoints = points(0);
    for (const weight of weights) {
      const next: IPoints = points(weight);
      const elbowed: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(next.elbow, last.elbow),
      );
      const wristed: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(next.wrist, last.wrist),
      );
      elbowLength += elbowed;
      wristLength += wristed;
      tipLength += AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(next.tip, last.tip),
      );
      if (timed) {
        peak = Math.max(peak, elbowed * samples);
        peak = Math.max(peak, wristed * samples);
      }
      last = next;
    }
    return { elbow: elbowLength, wrist: wristLength, tip: tipLength, peak };
  };
}

/*
 * The three probes' places at one weight of the blend.
 */
interface IPoints {
  elbow: IAutoMovieVector3;
  wrist: IAutoMovieVector3;
  tip: IAutoMovieVector3;
}
