import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { jointToQuaternionOnBasis } from "../../kinematics/internal/jointToQuaternionOnBasis";
import { readNormalizedQuaternion } from "../../math/internal/readNormalizedQuaternion";
import type { AutoMovieEngineMotionJointProjection } from "../AutoMovieEngineMotionJointProjection";
import { prepareJointProjectionClamp } from "./prepareJointProjectionClamp";

/*
 * Rank the analytic box projector's actual admitted candidates under its
 * original normalized-dot, summation-error and nearest-reference tie policy.
 * The caller supplies the already completed finite candidate pairs, actual
 * query reference/clamp and local target; this helper changes no enumeration,
 * callback, numerical expression or result ownership.
 *
 * Empty scratch capacity belongs to the fixed projector. A synchronous query
 * leases it exclusively; reentrant clamp queries use separate temporary
 * containers. finally clears every joint and target reference on success or
 * throw.
 * Selected joints and requested raw quaternion copies remain independent.
 * Parameter props: Fixed mobile axes, exact composer/converter and original
 * equality under one unchanged rig.
 * Returns: A query scorer accepting current target/reference/pairs/clamp and
 * the original paired-output demand.
 */
export function prepareJointProjectionScores(
  props: IProps,
): (
  local: IAutoMovieQuaternion,
  reference: IAutoMovieJointPose,
  pairs: readonly number[],
  clamp: ReturnType<typeof prepareJointProjectionClamp>,
  requested: boolean,
) => IEvaluation {
  const { mobile, clinical, sameJoint }: IProps = props;
  const first: ClinicalAxis = mobile[0]!;
  const second: ClinicalAxis | undefined = mobile[1];
  const unitRoundoff: number = Number.EPSILON / 2;
  const gamma: number = (4 * unitRoundoff) / (1 - 4 * unitRoundoff);
  const queryStorage: ReturnType<typeof createStorage> = createStorage();

  /*
   * A workspace's scorer, made at its first query and kept with it: the
   * composer, whose memo of axis factors is keyed by each exact angle, so one
   * kept from an earlier query composes every joint as a fresh one does, and
   * the visitors, which read the query's target from the workspace. A nested
   * query's temporary workspace takes its own, so a query never reads
   * another's target.
   */
  function scorer(storage: IWorkspace): (joint: IAutoMovieJointPose) => number {
    const compose: ReturnType<IProps["composition"]> = props.composition();
    // The candidates' cells, appended as the original array's pushes were,
    // into capacity the workspace keeps between queries.
    function push(a: number, b: number, c: number, d: number): void {
      if (storage.cells + 4 > storage.scores.length) {
        const grown: Float64Array = new Float64Array(2 * storage.scores.length);
        grown.set(storage.scores);
        storage.scores = grown;
      }
      const cells: Float64Array = storage.scores;
      const at: number = storage.cells;
      cells[at] = a;
      cells[at + 1] = b;
      cells[at + 2] = c;
      cells[at + 3] = d;
      storage.cells = at + 4;
    }
    function normalizedScore(
      normalizedX: number,
      normalizedY: number,
      normalizedZ: number,
      normalizedW: number,
      joint: IAutoMovieJointPose,
    ): number {
      const local: IAutoMovieQuaternion = storage.local;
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
      const index: number = storage.count;
      storage.joints[storage.count++] = joint;
      push(
        Math.abs(value),
        (gamma * magnitude) / (1 - gamma) + 4 * Number.MIN_VALUE,
        0,
        -1,
      );
      return index;
    }
    function scoreScalars(
      x: number,
      y: number,
      z: number,
      w: number,
      joint: IAutoMovieJointPose,
    ): number {
      const index: number = readNormalizedQuaternion.fromScalars(
        x,
        y,
        z,
        w,
        normalizedScore,
        joint,
      );
      push(x, y, z, w);
      return index;
    }
    return (joint: IAutoMovieJointPose): number =>
      compose(joint, scoreScalars, joint);
  }
  return (
    local: IAutoMovieQuaternion,
    reference: IAutoMovieJointPose,
    pairs: readonly number[],
    clamp: ReturnType<typeof prepareJointProjectionClamp>,
    requested: boolean,
  ): IEvaluation => {
    // Four rounded products followed by three additions give gamma(4):
    // Higham, Accuracy and Stability of Numerical Algorithms, section 3.1;
    // https://epubs.siam.org/doi/10.1137/18M1226312 recalls gamma(n).
    // Four least-subnormal units cover gradual-underflow product errors.
    const storage: IWorkspace = queryStorage.acquire(local);
    const score: (joint: IAutoMovieJointPose) => number = (storage.score ??=
      scorer(storage));
    try {
      const joints: IWorkspace["joints"] = storage.joints;
      score(reference);
      let maximum: number = 0;
      for (let pair: number = 0; pair < pairs.length; pair += 2) {
        const admitted: IAutoMovieJointPose = clamp.candidate(
          first,
          second,
          pairs[pair]!,
          pairs[pair + 1]!,
          clinical,
        );

        // The same admitted coordinates under this query's unchanged target,
        // basis and frame compose the same quaternion, including null/-0.
        // Equal first coordinates (`===`, as the row's map keyed them, -0 as
        // 0) only narrow the scan, newest first as the row's chain ran;
        // sameJoint below still distinguishes signed zeros, every other
        // coordinate and bone. A query holds a few candidates, so the scan
        // replaces a map rebuilt every query.
        const coordinate: number | null = admitted[first];
        let head: number | undefined;
        let known: number | undefined;
        for (let index: number = storage.count - 1; index >= 0; --index) {
          const other: IAutoMovieJointPose = joints[index]!;
          if (other[first] !== coordinate) continue;
          head ??= index;
          if (sameJoint(other, admitted)) {
            known = index;
            break;
          }
        }
        if (known !== undefined) continue;
        const next: number = score(admitted);
        const offset: number = next * ScoreField.STRIDE;
        const cells: Float64Array = storage.scores;
        for (const axis of mobile) {
          const value: number | null = admitted[axis];
          const coordinate: number = value === null ? clinical(axis, 0) : value;
          const origin: number | null = reference[axis];
          cells[offset + ScoreField.DISTANCE]! +=
            (coordinate - (origin === null ? clinical(axis, 0) : origin)) ** 2;
        }
        cells[offset + ScoreField.PREVIOUS] = head ?? -1;
        if (
          cells[offset + ScoreField.VALUE]! >
          cells[maximum * ScoreField.STRIDE + ScoreField.VALUE]!
        )
          maximum = next;
      }
      const scores: Float64Array = storage.scores;
      let best: number = 0;
      let bestDistance: number = Infinity;
      const maximumOffset: number = maximum * ScoreField.STRIDE;
      const maximumLow: number =
        scores[maximumOffset + ScoreField.VALUE]! -
        scores[maximumOffset + ScoreField.ERROR]!;
      const maximumHigh: number =
        scores[maximumOffset + ScoreField.VALUE]! +
        scores[maximumOffset + ScoreField.ERROR]!;
      for (let candidate: number = 0; candidate < storage.count; candidate++) {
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
    } finally {
      queryStorage.release(storage);
    }
  };
}

/*
 * Original degree-valued clinical coordinate names.
 */
type ClinicalAxis = "flexion" | "abduction" | "twist";

/*
 * Fixed rig/scorer dependencies shared by one projector's independent queries.
 */
interface IProps {
  /*
   * One or two positive-width coordinates, in the original stable order.
   */
  mobile: readonly ClinicalAxis[];
  /*
   * Original query-owned composition factory with fixed rig arithmetic.
   */
  composition: ReturnType<typeof jointToQuaternionOnBasis.prepareScalarQueries>;
  /*
   * Original rig-to-clinical conversion owner, including lazy frame admission.
   */
  clinical: (axis: ClinicalAxis, angle: number) => number;
  /*
   * Exact original bone/F/A/T equality, including null and signed zero.
   */
  sameJoint: (a: IAutoMovieJointPose, b: IAutoMovieJointPose) => boolean;
}

/*
 * Original joint-only or explicitly requested paired projection output.
 */
type IEvaluation =
  | IAutoMovieJointPose
  | AutoMovieEngineMotionJointProjection.IProjection;

/*
 * Scores and raw components of each ordered candidate; links use -1 as absent.
 */
const enum ScoreField {
  /*
   * Absolute normalized actual-target dot.
   */
  VALUE = 0,
  /*
   * Existing four-product roundoff radius.
   */
  ERROR = 1,
  /*
   * Squared clinical distance from the unchanged query reference.
   */
  DISTANCE = 2,
  /*
   * Previous candidate index in this first-coordinate row, or -1.
   */
  PREVIOUS = 3,
  /*
   * Original unnormalized composition, retained without a quaternion record.
   */
  RAW_X = 4,
  /*
   * Original raw vector Y component.
   */
  RAW_Y = 5,
  /*
   * Original raw vector Z component.
   */
  RAW_Z = 6,
  /*
   * Original raw scalar component.
   */
  RAW_W = 7,
  /*
   * Fixed cells per candidate, independent of the query's numerical inputs.
   */
  STRIDE = 8,
}

/*
 * Empty-on-release containers for one active analytic projection.
 */
interface IWorkspace {
  /*
   * Current admitted joint records, never shared with a nested query; the
   * first `count` are this query's.
   */
  joints: (IAutoMovieJointPose | undefined)[];
  /*
   * The query's candidates so far.
   */
  count: number;
  /*
   * Original indexed score/tie/raw quaternion cells; the first `cells` are
   * this query's, and the capacity is kept for the next query.
   */
  scores: Float64Array;
  /*
   * The cells written so far.
   */
  cells: number;
  /*
   * The current query's normalized local target, set as the workspace is
   * acquired; the identity (`RELEASED`) between queries, so no query's target
   * is kept.
   */
  local: IAutoMovieQuaternion;
  /*
   * The scorer this workspace's queries share (`scorer`), made at its first
   * query.
   */
  score?: (joint: IAutoMovieJointPose) => number;
}

/*
 * Lease primary capacity exclusively and discard temporary nested storage.
 */
function createStorage(): ICreateStorageResult {
  const primary: IWorkspace = createWorkspace();
  let active: boolean = false;
  return {
    acquire: (local: IAutoMovieQuaternion): IWorkspace => {
      const workspace: IWorkspace = active ? createWorkspace() : primary;
      active = true;
      workspace.local = local;
      return workspace;
    },
    release: (workspace: IWorkspace): void => {
      // Every joint reference is cleared; the arrays keep their capacity, so
      // the next query appends into them without growing them again.
      workspace.joints.fill(undefined, 0, workspace.count);
      workspace.count = 0;
      workspace.cells = 0;
      workspace.local = RELEASED;
      if (workspace === primary) active = false;
    },
  };
}

/*
 * Allocate one unshared set of empty analytic-search containers.
 */
function createWorkspace(): IWorkspace {
  return {
    joints: [],
    count: 0,
    scores: new Float64Array(64),
    cells: 0,
    local: RELEASED,
  };
}

/*
 * A released workspace's target: the identity, owned by no query.
 */
const RELEASED: IAutoMovieQuaternion = Object.freeze({
  x: 0,
  y: 0,
  z: 0,
  w: 1,
});

interface ICreateStorageResult {
  /*
   * Acquire empty exclusive arrays for one synchronous query, holding its
   * normalized local target.
   */
  acquire(local: IAutoMovieQuaternion): IWorkspace;
  /*
   * Clear all query references and release any primary lease.
   */
  release(workspace: IWorkspace): void;
}
