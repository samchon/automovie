import type { AutoMovieClinicalAxis, IAutoMovieJointPose, IAutoMovieQuaternion, IAutoMovieRestFrame } from "@automovie/interface";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "./IJointProjectionScorer";
import { prepareAdmitJointProjectionCandidate } from "./prepareAdmitJointProjectionCandidate";
import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import { sameJointPose } from "./sameJointPose";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { ICandidate } from "./ICandidate";
import { prepareScore } from "./prepareScore";

/**
 * Rank the analytic box projector's admitted candidates under the
 * normalized-dot, summation-error and nearest-reference tie policy. The query
 * supplies the completed finite candidate pairs, its reference and clamp and
 * the local target.
 *
 * Selected joints and requested raw quaternion copies stay independent. A
 * candidate admitted again is skipped before it is composed and scored.
 */
export function prepareJointProjectionScores(
  mobile: readonly AutoMovieClinicalAxis[],
  compose: IJointComposer,
  frame: IAutoMovieRestFrame | undefined,
): IJointProjectionScorer {
  const axes: readonly IPrepareClinicalAxisClinicalAxis[] = mobile.map(
    (axis: AutoMovieClinicalAxis): IPrepareClinicalAxisClinicalAxis =>
      prepareClinicalAxis(frame, axis),
  );
  const admit: (
    clamp: IJointProjectionClamp,
    x: number,
    y: number,
  ) => IAutoMovieJointPose = prepareAdmitJointProjectionCandidate(
    axes[0]!,
    axes[1],
  );
  const score: (
    local: IAutoMovieQuaternion,
    joint: IAutoMovieJointPose,
    distance: number,
  ) => ICandidate = prepareScore(compose);
  return (
    local: IAutoMovieQuaternion,
    reference: IAutoMovieJointPose,
    pairs: readonly number[],
    clamp: IJointProjectionClamp,
    requested: boolean,
  ): IJointProjectionEvaluation => {
    const origins: readonly number[] = axes.map(
      ({ read, zero }: IPrepareClinicalAxisClinicalAxis): number => read(reference) ?? zero,
    );
    const candidates: ICandidate[] = [score(local, reference, 0)];
    let maximum: ICandidate = candidates[0]!;
    for (let pair: number = 0; pair < pairs.length; pair += 2) {
      const admitted: IAutoMovieJointPose = admit(
        clamp,
        pairs[pair]!,
        pairs[pair + 1]!,
      );
      if (
        candidates.some(({ joint }: ICandidate): boolean =>
          sameJointPose(joint, admitted),
        )
      )
        continue;
      const distance: number = axes.reduce(
        (sum: number, { read, zero }: IPrepareClinicalAxisClinicalAxis, i: number): number =>
          sum + ((read(admitted) ?? zero) - origins[i]!) ** 2,
        0,
      );
      const next: ICandidate = score(local, admitted, distance);
      candidates.push(next);
      if (next.value > maximum.value) maximum = next;
    }
    const low: number = maximum.value - maximum.error;
    const high: number = maximum.value + maximum.error;
    let best: ICandidate = candidates[0]!;
    let bestDistance: number = Infinity;
    for (const candidate of candidates)
      if (
        candidate.value + candidate.error >= low &&
        high >= candidate.value - candidate.error &&
        candidate.distance < bestDistance
      ) {
        best = candidate;
        bestDistance = candidate.distance;
      }
    return requested
      ? { joint: best.joint, quaternion: { ...best.quaternion } }
      : best.joint;
  };
}
