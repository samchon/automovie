import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { readNormalizedQuaternionScalars } from "../../internal/rotation/readNormalizedQuaternionScalars";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "./IJointProjectionScorer";
import { prepareAdmitJointProjectionCandidate } from "./prepareAdmitJointProjectionCandidate";
import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import { sameJointPose } from "./sameJointPose";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";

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
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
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

/**
 * Four rounded products followed by three additions give gamma(4): Higham,
 * Accuracy and Stability of Numerical Algorithms, section 3.1;
 * https://epubs.siam.org/doi/10.1137/18M1226312 recalls gamma(n).
 */
const GAMMA: number =
  (4 * (Number.EPSILON / 2)) / (1 - 4 * (Number.EPSILON / 2));

/**
 * One admitted candidate of a projection.
 */
interface ICandidate extends IScore {
  /**
   * The admitted joint.
   */
  joint: IAutoMovieJointPose;

  /**
   * Its unnormalized composition.
   */
  quaternion: IAutoMovieQuaternion;

  /**
   * Squared clinical distance from the query reference.
   */
  distance: number;
}

/**
 * A composition's score against the target.
 */
interface IScore {
  /**
   * Absolute normalized target dot.
   */
  value: number;

  /**
   * Four-product roundoff radius.
   */
  error: number;
}

/**
 * A reader of one joint's composition and score.
 */
function prepareScore(
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
): (
  local: IAutoMovieQuaternion,
  joint: IAutoMovieJointPose,
  distance: number,
) => ICandidate {
  return (
    local: IAutoMovieQuaternion,
    joint: IAutoMovieJointPose,
    distance: number,
  ): ICandidate => {
    const { x, y, z, w }: IAutoMovieQuaternion = compose(joint);
    return {
      ...readNormalizedQuaternionScalars(x, y, z, w, normalizedScore, local),
      joint,
      quaternion: { x, y, z, w },
      distance,
    };
  };
}

/**
 * The absolute dot and its roundoff radius; four least-subnormal units cover
 * gradual-underflow product errors.
 */
function normalizedScore(
  normalizedX: number,
  normalizedY: number,
  normalizedZ: number,
  normalizedW: number,
  local: IAutoMovieQuaternion,
): IScore {
  const x: number = local.x * normalizedX;
  const y: number = local.y * normalizedY;
  const z: number = local.z * normalizedZ;
  const w: number = local.w * normalizedW;
  let value: number = 0;
  value += x;
  value += y;
  value += z;
  value += w;
  let magnitude: number = 0;
  magnitude += Math.abs(x);
  magnitude += Math.abs(y);
  magnitude += Math.abs(z);
  magnitude += Math.abs(w);
  return {
    value: Math.abs(value),
    error: (GAMMA * magnitude) / (1 - GAMMA) + 4 * Number.MIN_VALUE,
  };
}
