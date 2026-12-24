import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IPoseHolder } from "./IPoseHolder";
import type { IPoseState } from "./IPoseState";
import { findPoseHolder } from "./findPoseHolder";
import { hasAttitudeBelow } from "./hasAttitudeBelow";
import { holdParted } from "./holdParted";
import { orderKnots } from "./orderKnots";
import { readPoseState } from "./readPoseState";
import { settleEnd } from "./settleEnd";
import { tellJoin } from "./tellJoin";

/**
 * Join solved poses by cubics with their values and rates, as a whole movement or as the
 * difference from the one below.
 *
 * The cubic of a piece misses the true movement by at most `h⁴ / 384` times its greatest
 * fourth derivative, for a piece of `h` seconds and in the unit of the curve, so by a
 * sixteenth of it on half the piece. A correction that begins with nothing grows by the
 * same cubic, which has the least integral of the squared acceleration of all curves
 * with these ends.
 *
 * An attitude is joined in its four numbers. Over a base this is the sum of two cubics
 * and so exact. It is not a turn at an even speed: a correction by 60 degrees on a base
 * that turns by 90 meanwhile is by at most 1.09 times as fast as the product of both
 * turns would be, one by 120 on 360 degrees by 3.1 times.
 *
 * @reference J. Lee, S. Y. Shin, "A Hierarchical Approach to Interactive Motion Editing for Human-like Figures", SIGGRAPH 1999, https://doi.org/10.1145/311535.311539, sections 3.1 and 4.2 to 4.5: solves at single moments, nearest to the movement below, whose differences are joined. Departure: the knots stand where the caller needs them and not at even steps, and the curve takes the solved rates.
 * @reference Klampt 371bb984 (BSD-3-Clause), `Cpp/Planning/ConstrainedInterpolator.cpp`, `SmoothConstrainedInterpolator::Make`: cubics whose slopes satisfy the constraint at their ends. Departure: the caller chooses the knots and tests between them.
 * @reference L. Kovar, J. Schreiner, M. Gleicher, "Footskate Cleanup for Motion Capture Editing", SCA 2002, https://doi.org/10.1145/545261.545277, sections 4.2 to 4.5: a correction that fades to nothing with rate 0. Departure: the time of the fade is the caller's.
 */
export function joinPoses(
  props: AutoMovieKinematicsPoseJoining.IProps,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const { staging, base, unknowns, holders, ends } = props;
  const told: StagedFinding[] = [];
  const knots: readonly AutoMovieKinematicsPoseJoining.IKnot[] = orderKnots(
    props.knots,
    told,
  );
  const opens: number | null = settleEnd(ends[0], knots[0]!.second, -1, told);
  const closes: number | null = settleEnd(
    ends[1],
    knots[knots.length - 1]!.second,
    1,
    told,
  );

  const joined: IAutoMovieResolvedPieces[] = [];
  for (const unknown of unknowns) {
    const { id, rig } = staging.bodies[unknown.body]!;
    let relation: number = holders[unknown.body]!;
    let holder: IPoseHolder | null | undefined = unknown.root
      ? findPoseHolder(staging, unknown.body, relation)
      : null;
    if (holder === undefined) {
      told.push(tellJoin({
        kind: "unsupported",
        value: relation,
        expected: "A relation whose other frame is rigid in a link of another body",
        reason: `The root of ${id} cannot be stated in the frame of statement ${relation}, because that frame is not rigid in a link of another body. It is stated in the world.`,
        fix: "Name a relation to a site or a link of another body, or state the root in the world.",
      }, unknown.body));
      [holder, relation] = [null, -1];
    }

    const free: boolean = unknown.root && !hasAttitudeBelow(base, unknown.body);
    const states: IBodyKnot[] = [];
    let first: IAutoMovieResolvedPose.IBody | undefined;
    for (const knot of knots) {
      const read = (
        pose: IAutoMovieResolvedPose,
        side: "left" | "right",
      ): IPoseState | null =>
        readPoseState(
          props,
          unknown,
          { relation, link: holder! },
          pose,
          knot.second,
          side,
          told,
        );
      const after: IPoseState | null = read(knot.after, "right");
      const before: IPoseState | null = read(knot.before ?? knot.after, "left") ??
        after;
      if (!after || !before) continue;
      if (free) {
        const earlier: IPoseState | undefined = states[states.length -
          1]?.after;
        if (earlier) faceAlike(before, earlier);
        faceAlike(after, before);
      }
      first ??= knot.after.bodies.find((one) => one.body === unknown.body);
      states.push({ second: knot.second, before, after });
    }
    if (states.length === 0) continue;

    const ahead: number = unknown.root ? 7 : 0;
    // Nothing, but for a root that nothing moves below: it waits at its nearest pose.
    const rest = (second: number, { values }: IPoseState): IBodyKnot => {
      const state: IPoseState = {
        values: new Float64Array(values.length),
        rates: new Float64Array(values.length),
      };
      if (free) {
        state.values.set(values.subarray(0, 7));
        told.push(tellJoin({
          kind: "missing",
          value: second,
          expected: "A movement of the root below a correction of it",
          reason: `The correction of the root of ${id} shall be nothing at ${second} s, and nothing moves the root below it. It stands there as in the nearest pose.`,
          fix: "Hand on the curves of the root, or keep the values at the ends.",
        }, unknown.body));
      }
      return { second, before: state, after: state };
    };
    if (opens !== null) states.unshift(rest(opens, states[0]!.before));
    if (closes !== null)
      states.push(rest(closes, states[states.length - 1]!.after));

    // One pose alone stands still, in one piece that reaches beyond it.
    const still: boolean = states.length === 1;
    const seconds: readonly number[] = states.map(({ second }) => second);
    const times: Float64Array = Float64Array.from(
      still ? [seconds[0]!, seconds[0]! + 1] : seconds,
    );
    const write = (
      kind: IAutoMovieStagedCurve["kind"],
      span: IAutoMovieStagedCurve["width"],
      from: number,
    ): IAutoMovieStagedCurve => {
      const coefficients: Float64Array = new Float64Array(
        4 * span * (times.length - 1),
      );
      for (let piece: number = 0; piece < times.length - 1; ++piece)
        for (let c: number = 0; c < span; ++c) {
          const at: number = 4 * (piece * span + c);
          const start: IPoseState = states[piece]!.after;
          if (still) coefficients[at] = start.values[from + c]!;
          else {
            const end: IPoseState = states[piece + 1]!.before;
            AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
              coefficients,
              at,
              times[piece + 1]! - times[piece]!,
              start.values[from + c]!,
              start.rates[from + c]!,
              end.values[from + c]!,
              end.rates[from + c]!,
            );
          }
        }
      return { kind, width: span, times, coefficients };
    };
    const coordinates: (IAutoMovieStagedCurve | null)[] = rig.coordinates.map(
      () => null,
    );
    unknown.coordinates.forEach((coordinate, index) => {
      coordinates[coordinate] = write("scalar", 1, ahead + index);
    });
    joined.push({
      body: unknown.body,
      interval: { start: seconds[0]!, end: seconds[seconds.length - 1]! },
      holder: relation,
      place: unknown.root ? write("place", 3, 0) : null,
      attitude: unknown.root ? write("attitude", 4, 3) : null,
      coordinates,
      still: base ? new Float64Array(coordinates.length) : first!.values.slice(),
      ...(!base && holdParted(first!, seconds[0]!)),
    });
  }
  return answerWith(joined, told);
}

/** What a body does at one second, on both of its sides. */
interface IBodyKnot {
  readonly second: number;
  readonly before: IPoseState;
  readonly after: IPoseState;
}

/** Give an attitude the sign that is nearer to another one, so that the way between them is the short one. */
function faceAlike(state: IPoseState, other: IPoseState): void {
  let nearness: number = 0;
  for (let c: number = 3; c < 7; ++c)
    nearness += state.values[c]! * other.values[c]!;
  if (nearness >= 0) return;
  for (let c: number = 3; c < 7; ++c) {
    state.values[c] = -state.values[c]!;
    state.rates[c] = -state.rates[c]!;
  }
}
