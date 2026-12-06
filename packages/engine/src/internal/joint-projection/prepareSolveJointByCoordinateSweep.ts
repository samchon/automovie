import type { IAutoMovieJointPose, IAutoMovieQuaternion } from "@automovie/interface";
import type { IJointProjectionEvaluation } from "./IJointProjectionEvaluation";
import { prepareClampKeepsJointReading } from "./prepareClampKeepsJointReading";
import { prepareClinicalAxis } from "../hinged-arm-fit/prepareClinicalAxis";
import { preparePairJointProjection } from "./preparePairJointProjection";
import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { ICoordinateSweepFixed } from "./ICoordinateSweepFixed";
import type { ICoordinateSweepInput } from "./ICoordinateSweepInput";
import type { ICoordinateSweepQuery } from "./ICoordinateSweepQuery";
import type { IComposed } from "./IComposed";
import { prepareComposition } from "./prepareComposition";
import { prepareLine } from "./prepareLine";

/**
 * A reader that projects one target by refining a clinical coordinate at a time, for a
 * domain the analytic box ranking does not cover: at most four sweeps, none
 * after a sweep that moves nothing.
 *
 * Along one clinical coordinate, the others held, the composition is a
 * product of axis rotations of which one turns, so its signed dot with the
 * target is `A cos(r / 2) + B sin(r / 2)` in that coordinate's rig angle `r`:
 * `A` is the dot at a rig angle of 0 and `B` at half a turn. Its size is
 * greatest where `r / 2 = atan2(B, A)`, half a turn of `r / 2` apart, and the
 * error has no other minimum between the span's ends. Where the clamp leaves
 * the line's candidates as asked (a box's own coordinates), the line's least
 * error is at a stationary value inside the span or at one of its ends, read
 * with no search. A clamp that moves a candidate off the line (a coupled gate,
 * a foreign callback) composes something else there, and that line keeps its
 * forty-step golden-section search, a bounded local search with no
 * global-optimum guarantee.
 */
export function prepareSolveJointByCoordinateSweep({
  frame,
  compose,
}: ICoordinateSweepFixed): (
  input: ICoordinateSweepInput,
) => IJointProjectionEvaluation {
  const keeps: (
    shown: IAutoMovieJointPose,
    raw: IAutoMovieJointPose,
  ) => boolean = prepareClampKeepsJointReading(frame);
  const pair: (
    joint: IAutoMovieJointPose,
    requested: boolean,
    quaternion?: IAutoMovieQuaternion,
  ) => IJointProjectionEvaluation = preparePairJointProjection(compose);
  const prepareComposed: (
    local: IAutoMovieQuaternion,
  ) => (joint: IAutoMovieJointPose) => IComposed = prepareComposition(compose);
  const lines: readonly ((
    query: ICoordinateSweepQuery,
  ) => (held: IAutoMovieJointPose) => IComposed | null)[] = [
    prepareClinicalAxis(frame, "flexion"),
    prepareClinicalAxis(frame, "abduction"),
    prepareClinicalAxis(frame, "twist"),
  ].map(
    (
      axis: IPrepareClinicalAxisClinicalAxis,
    ): ((
      query: ICoordinateSweepQuery,
    ) => (held: IAutoMovieJointPose) => IComposed | null) =>
      prepareLine(axis, compose),
  );
  return ({
    local,
    raw,
    clamp,
    requested,
  }: ICoordinateSweepInput): IJointProjectionEvaluation => {
    const reference: IAutoMovieJointPose = clamp.reference;
    if (keeps(reference, raw)) return pair(reference, requested);
    const composed: (joint: IAutoMovieJointPose) => IComposed =
      prepareComposed(local);
    const query: ICoordinateSweepQuery = { local, clamp, composed };
    const read: readonly ((held: IAutoMovieJointPose) => IComposed | null)[] =
      lines.map(
        (
          line: (
            query: ICoordinateSweepQuery,
          ) => (held: IAutoMovieJointPose) => IComposed | null,
        ): ((held: IAutoMovieJointPose) => IComposed | null) => line(query),
      );
    let effector: IComposed | null = null;
    for (let pass: number = 0; pass < 4; pass++) {
      // A sweep that moves nothing leaves every later sweep the same lines to
      // read, with the same answers.
      let moved: boolean = false;
      for (const line of read) {
        const held: IAutoMovieJointPose = effector?.joint ?? reference;
        const candidate: IComposed | null = line(held);
        if (candidate === null) continue;
        const kept: IComposed = effector ?? composed(held);
        moved ||= candidate.error < kept.error;
        effector = candidate.error < kept.error ? candidate : kept;
      }
      if (!moved) break;
    }
    return pair(effector?.joint ?? reference, requested, effector?.quaternion);
  };
}
