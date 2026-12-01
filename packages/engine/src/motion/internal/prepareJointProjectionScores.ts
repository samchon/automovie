import type {
  AutoMovieClinicalAxis,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { readNormalizedQuaternionScalars } from "../../math/internal/readNormalizedQuaternionScalars";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import type { IJointProjectionScorer } from "./IJointProjectionScorer";
import { admitJointProjectionCandidate } from "./admitJointProjectionCandidate";
import { readClinicalAxisAngle } from "./readClinicalAxisAngle";
import { sameJointPose } from "./sameJointPose";

/*
 * Rank the analytic box projector's admitted candidates under the
 * normalized-dot, summation-error and nearest-reference tie policy. The query
 * supplies the completed finite candidate pairs, its reference and clamp and
 * the local target.
 *
 * Each query owns its workspace, so a reentrant clamp query meets no other's.
 * Selected joints and requested raw quaternion copies stay independent.
 */
export function prepareJointProjectionScores(
  mobile: readonly AutoMovieClinicalAxis[],
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
  frame: IAutoMovieRestFrame | undefined,
): IJointProjectionScorer {
  const first: AutoMovieClinicalAxis = mobile[0]!;
  const second: AutoMovieClinicalAxis | undefined = mobile[1];
  return (
    local: IAutoMovieQuaternion,
    reference: IAutoMovieJointPose,
    pairs: readonly number[],
    clamp: IJointProjectionClamp,
    requested: boolean,
  ): IJointProjectionEvaluation => {
    const workspace: IWorkspace = createWorkspace(local);
    const joints: IWorkspace["joints"] = workspace.joints;
    score(workspace, compose, reference);
    let maximum: number = 0;
    for (let pair: number = 0; pair < pairs.length; pair += 2) {
      const admitted: IAutoMovieJointPose = admitJointProjectionCandidate(
        clamp,
        frame,
        first,
        second,
        pairs[pair]!,
        pairs[pair + 1]!,
      );

      // The same admitted coordinates under this query's unchanged target,
      // basis and frame compose the same quaternion, including null/-0.
      // Equal first coordinates (`===`, -0 as 0) only narrow the scan,
      // newest first; sameJointPose below still distinguishes signed zeros,
      // every other coordinate and bone. A query holds a few candidates, so
      // the scan replaces a map rebuilt every query.
      const coordinate: number | null = admitted[first];
      let head: number | undefined;
      let known: number | undefined;
      for (let index: number = workspace.count - 1; index >= 0; --index) {
        const other: IAutoMovieJointPose = joints[index]!;
        if (other[first] !== coordinate) continue;
        if (head === undefined) head = index;
        if (sameJointPose(other, admitted)) {
          known = index;
          break;
        }
      }
      if (known !== undefined) continue;
      const next: number = score(workspace, compose, admitted);
      const offset: number = next * ScoreField.STRIDE;
      const cells: Float64Array = workspace.scores;
      for (const axis of mobile) {
        const value: number | null = admitted[axis];
        const at: number =
          value === null ? readClinicalAxisAngle(frame, axis, 0) : value;
        const origin: number | null = reference[axis];
        cells[offset + ScoreField.DISTANCE]! +=
          (at -
            (origin === null
              ? readClinicalAxisAngle(frame, axis, 0)
              : origin)) **
          2;
      }
      cells[offset + ScoreField.PREVIOUS] = head ?? -1;
      if (
        cells[offset + ScoreField.VALUE]! >
        cells[maximum * ScoreField.STRIDE + ScoreField.VALUE]!
      )
        maximum = next;
    }
    const scores: Float64Array = workspace.scores;
    let best: number = 0;
    let bestDistance: number = Infinity;
    const maximumOffset: number = maximum * ScoreField.STRIDE;
    const maximumLow: number =
      scores[maximumOffset + ScoreField.VALUE]! -
      scores[maximumOffset + ScoreField.ERROR]!;
    const maximumHigh: number =
      scores[maximumOffset + ScoreField.VALUE]! +
      scores[maximumOffset + ScoreField.ERROR]!;
    for (let candidate: number = 0; candidate < workspace.count; candidate++) {
      const offset: number = candidate * ScoreField.STRIDE;
      if (
        scores[offset + ScoreField.VALUE]! +
          scores[offset + ScoreField.ERROR]! >=
          maximumLow &&
        maximumHigh >=
          scores[offset + ScoreField.VALUE]! -
            scores[offset + ScoreField.ERROR]! &&
        scores[offset + ScoreField.DISTANCE]! < bestDistance
      ) {
        best = candidate;
        bestDistance = scores[offset + ScoreField.DISTANCE]!;
      }
    }
    if (!requested) return joints[best]!;
    const offset: number = best * ScoreField.STRIDE;
    return {
      joint: joints[best]!,
      quaternion: {
        x: scores[offset + ScoreField.RAW_X]!,
        y: scores[offset + ScoreField.RAW_Y]!,
        z: scores[offset + ScoreField.RAW_Z]!,
        w: scores[offset + ScoreField.RAW_W]!,
      },
    };
  };
}

/*
 * Four rounded products followed by three additions give gamma(4): Higham,
 * Accuracy and Stability of Numerical Algorithms, section 3.1;
 * https://epubs.siam.org/doi/10.1137/18M1226312 recalls gamma(n).
 */
const GAMMA: number =
  (4 * (Number.EPSILON / 2)) / (1 - 4 * (Number.EPSILON / 2));

/*
 * Scores and raw components of each ordered candidate; links use -1 as absent.
 */
const enum ScoreField {
  /*
   * Absolute normalized target dot.
   */
  VALUE = 0,
  /*
   * Four-product roundoff radius.
   */
  ERROR = 1,
  /*
   * Squared clinical distance from the query reference.
   */
  DISTANCE = 2,
  /*
   * Previous candidate index in this first-coordinate row, or -1.
   */
  PREVIOUS = 3,
  /*
   * Unnormalized composition, kept without a quaternion record.
   */
  RAW_X = 4,
  /*
   * Raw vector Y component.
   */
  RAW_Y = 5,
  /*
   * Raw vector Z component.
   */
  RAW_Z = 6,
  /*
   * Raw scalar component.
   */
  RAW_W = 7,
  /*
   * Fixed cells per candidate.
   */
  STRIDE = 8,
}

/*
 * The containers of one analytic projection.
 */
interface IWorkspace {
  /*
   * Admitted joint records.
   */
  joints: IAutoMovieJointPose[];
  /*
   * The query's candidates so far.
   */
  count: number;
  /*
   * Indexed score, tie and raw quaternion cells; the first `cells` are written.
   */
  scores: Float64Array;
  /*
   * The cells written so far.
   */
  cells: number;
  /*
   * The query's normalized local target.
   */
  local: IAutoMovieQuaternion;
  /*
   * The joint being composed, read by the composition's visitor.
   */
  pending: IAutoMovieJointPose | undefined;
}

/*
 * Allocate one query's empty containers.
 */
function createWorkspace(local: IAutoMovieQuaternion): IWorkspace {
  return {
    joints: [],
    count: 0,
    scores: new Float64Array(64),
    cells: 0,
    local,
    pending: undefined,
  };
}

/*
 * Compose one joint and append its score and raw cells; returns its index.
 */
function score(
  workspace: IWorkspace,
  compose: AutoMovieEngineKinematicsJointRotation.IComposer,
  joint: IAutoMovieJointPose,
): number {
  workspace.pending = joint;
  const composed: IAutoMovieQuaternion = compose(joint);
  return scoreScalars(
    composed.x,
    composed.y,
    composed.z,
    composed.w,
    workspace,
  );
}

/*
 * Append four cells, doubling the capacity when full.
 */
function push(
  workspace: IWorkspace,
  a: number,
  b: number,
  c: number,
  d: number,
): void {
  if (workspace.cells + 4 > workspace.scores.length) {
    const grown: Float64Array = new Float64Array(2 * workspace.scores.length);
    grown.set(workspace.scores);
    workspace.scores = grown;
  }
  const cells: Float64Array = workspace.scores;
  const at: number = workspace.cells;
  cells[at] = a;
  cells[at + 1] = b;
  cells[at + 2] = c;
  cells[at + 3] = d;
  workspace.cells = at + 4;
}

/*
 * Score the normalized composition, then keep its raw components.
 */
function scoreScalars(
  x: number,
  y: number,
  z: number,
  w: number,
  workspace: IWorkspace,
): number {
  const index: number = readNormalizedQuaternionScalars(
    x,
    y,
    z,
    w,
    normalizedScore,
    workspace,
  );
  push(workspace, x, y, z, w);
  return index;
}

/*
 * Record the pending joint with its absolute dot and the dot's roundoff
 * radius; four least-subnormal units cover gradual-underflow product errors.
 */
function normalizedScore(
  normalizedX: number,
  normalizedY: number,
  normalizedZ: number,
  normalizedW: number,
  workspace: IWorkspace,
): number {
  const local: IAutoMovieQuaternion = workspace.local;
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
  const index: number = workspace.count;
  workspace.joints[workspace.count++] = workspace.pending!;
  push(
    workspace,
    Math.abs(value),
    (GAMMA * magnitude) / (1 - GAMMA) + 4 * Number.MIN_VALUE,
    0,
    -1,
  );
  return index;
}
