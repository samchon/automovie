import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { refuseWay } from "../path-laying/refuseWay";
import type { IPoseHolder } from "./IPoseHolder";
import type { IPoseState } from "./IPoseState";
import { findPoseHolder } from "./findPoseHolder";
import { hasAttitudeBelow } from "./hasAttitudeBelow";
import { posesDiffer } from "./posesDiffer";
import { readPoseState } from "./readPoseState";

const PRODUCER = "AutoMovieKinematicsPoseJoining.join";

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
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> {
  const { staging, base, unknowns, holders, knots, ends } = props;
  const [first, last] = ends;
  const seconds: number[] = knots.map((knot) => knot.second);
  if (first.type === "nothing") seconds.unshift(first.second);
  if (last.type === "nothing") seconds.push(last.second);
  const stuck: number = seconds.findIndex((second, index) => index > 0 && second <= seconds[index - 1]!);
  if (stuck !== -1)
    return refuseWay(PRODUCER, {
      kind: "conflict",
      value: seconds[stuck]!,
      expected: "Solved seconds in rising order, with the ends of a correction outside them",
      reason: `A pose at ${seconds[stuck]!} s follows one at ${seconds[stuck - 1]!} s, so the piece between them has no length.`,
      fix: "Make one moment of both.",
    });

  const joined: IAutoMovieResolvedPieces[] = [];
  for (const unknown of unknowns) {
    const holder: IPoseHolder | null | undefined = unknown.root
      ? findPoseHolder(staging, unknown.body, holders[unknown.body]!)
      : null;
    if (holder === undefined)
      return refuseWay(PRODUCER, {
        kind: "unsupported",
        value: holders[unknown.body]!,
        expected: "A relation whose other frame is rigid in a link of another body",
        reason: `The root of ${staging.bodies[unknown.body]!.id} cannot be stated in the frame of statement ${holders[unknown.body]!}, because that frame is not rigid in a link of another body.`,
        fix: "State the root in the world.",
      }, ["bodies", unknown.body]);
    if (unknown.root && (first.type === "nothing" || last.type === "nothing") && !hasAttitudeBelow(base, unknown.body))
      return refuseWay(PRODUCER, {
        kind: "conflict",
        value: unknown.body,
        expected: "A movement of the root below a correction of it",
        reason: `The correction of the root of ${staging.bodies[unknown.body]!.id} shall grow out of nothing, and no attitude is there below it.`,
        fix: "Hand on the curves of the root, or keep the values at the ends.",
      }, ["bodies", unknown.body]);

    const width: number = (unknown.root ? 7 : 0) + unknown.coordinates.length;
    // Every knot has one value and a rate on each side of it.
    const nothing: IPoseState = { values: new Float64Array(width), rates: new Float64Array(width) };
    const states: (readonly [before: IPoseState, after: IPoseState])[] = [];
    for (const knot of knots) {
      if (knot.before && posesDiffer(knot.before, knot.after, unknown))
        return refuseWay(PRODUCER, {
          kind: "conflict",
          value: knot.second,
          expected: "One place of each body at each second",
          reason: `The solved pose of ${staging.bodies[unknown.body]!.id} jumps at ${knot.second} s: its values before and after differ.`,
          fix: "Solve one pose for this second. Its rates may differ on both sides.",
        }, ["bodies", unknown.body]);
      const read = (pose: IAutoMovieResolvedPose, side: AutoMovieCompilerSide): IAutoMovieStagingResult<IPoseState> =>
        readPoseState(props, unknown, holder, pose, knot.second, side);
      const after = read(knot.after, "right");
      if (!after.success) return after;
      const before = read(knot.before ?? knot.after, "left");
      if (!before.success) return before;
      if (unknown.root && !hasAttitudeBelow(base, unknown.body)) {
        const earlier: Float64Array | undefined = states.at(-1)?.[1].values;
        if (earlier && [3, 4, 5, 6].reduce((sum, c) => sum + earlier[c]! * after.value.values[c]!, 0) < 0)
          for (const { values, rates } of [before.value, after.value])
            for (let c: number = 3; c < 7; ++c) {
              values[c] = -values[c]!;
              rates[c] = -rates[c]!;
            }
      }
      states.push([before.value, after.value]);
    }
    if (first.type === "nothing") states.unshift([nothing, nothing]);
    if (last.type === "nothing") states.push([nothing, nothing]);

    // One pose alone stands still, in one piece that reaches beyond it.
    const still: boolean = states.length === 1;
    const times: Float64Array = Float64Array.from(still ? [seconds[0]!, seconds[0]! + 1] : seconds);
    const write = (kind: IAutoMovieStagedCurve["kind"], span: IAutoMovieStagedCurve["width"], from: number): IAutoMovieStagedCurve => {
      const coefficients: Float64Array = new Float64Array(4 * span * (times.length - 1));
      for (let piece: number = 0; piece < times.length - 1; ++piece)
        for (let c: number = 0; c < span; ++c) {
          const at: number = 4 * (piece * span + c);
          const start: IPoseState = states[piece]![1];
          if (still) coefficients[at] = start.values[from + c]!;
          else {
            const [end, onward] = states[piece + 1]!;
            AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
              coefficients, at, times[piece + 1]! - times[piece]!,
              start.values[from + c]!, start.rates[from + c]!, onward.values[from + c]!, end.rates[from + c]!,
            );
          }
        }
      return { kind, width: span, times, coefficients };
    };
    const coordinates: (IAutoMovieStagedCurve | null)[] = staging.bodies[unknown.body]!.rig.coordinates.map(() => null);
    unknown.coordinates.forEach((coordinate, index) => {
      coordinates[coordinate] = write("scalar", 1, (unknown.root ? 7 : 0) + index);
    });
    joined.push({
      body: unknown.body,
      interval: { start: seconds[0]!, end: seconds.at(-1)! },
      holder: holders[unknown.body]!,
      place: unknown.root ? write("place", 3, 0) : null,
      attitude: unknown.root ? write("attitude", 4, 3) : null,
      coordinates,
      still: base
        ? new Float64Array(coordinates.length)
        : knots[0]!.after.bodies.find((one) => one.body === unknown.body)!.values.slice(),
    });
  }
  return { success: true, value: joined };
}
