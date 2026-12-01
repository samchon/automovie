import { AutoMovieEngineMotionSampling, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { blendHumanJointBetween } from "../../posture/internal/blendHumanJointBetween";
import type { IHumanArmObservationArcsRate } from "./IHumanArmObservationArcsRate";
import { humanArmObservationArcSamples } from "./humanArmObservationArcSamples";

/*
 * The elbow's, the wrist's and the middle fingertip's arcs on the joint-space
 * blend from one arm to another, metres, on an actual solved base
 * (`reachingPose`, `longest`).
 */
export function humanArmObservationArcs(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMoviePose,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanArmClearance.IArm,
  to: IAutoMovieMotionHumanArmClearance.IArm,
  source?: IAutoMoviePoseResolution.ISource,
  rate?: IHumanArmObservationArcsRate,
): number[] {
  const probes: readonly AutoMovieHumanoidBone[] = [
    `${side}LowerArm`,
    `${side}Hand`,
    `${side}MiddleDistal`,
  ];
  // Keep the rig's output indices and ancestor demand fixed across the chords.
  const read: IHumanPoseBones = preparePoseBones(
    body,
    new Set(probes),
  );
  const resolution: IAutoMoviePoseResolution.Getter =
    prepareHumanPoseResolution(source);
  const upper: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}UpperArm`, from.upper, to.upper);
  const lower: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}LowerArm`, from.lower, to.lower);
  const hand: (share: number) => readonly [number, number, number] =
    blendHumanJointBetween(body, `${side}Hand`, from.hand, to.hand);
  function points(w: number): IAutoMovieVector3[] {
    const arm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: upper(w),
      lower: lower(w),
      hand: hand(w),
    };
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = read(
      HumanArmClearance.posed(base, side, arm),
      resolution(),
    );
    return probes.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieVector3 =>
        bones.get(bone)!.worldPosition,
    );
  }
  const length: number[] = [0, 0, 0];
  const samples: number = humanArmObservationArcSamples(body, side, probes);
  let last: IAutoMovieVector3[] = points(0);
  for (let i: number = 1; i <= samples; ++i) {
    const time: number = i / samples;
    const next: IAutoMovieVector3[] = points(
      rate === undefined
        ? time
        : AutoMovieEngineMotionSampling.minimumJerkShare(time),
    );
    next.forEach((p: IAutoMovieVector3, j: number): void => {
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(p, last[j]!),
      );
      length[j]! += distance;
      if (rate !== undefined && j < 2)
        rate.peak = Math.max(rate.peak, distance * samples);
    });
    last = next;
  }
  return length;
}
