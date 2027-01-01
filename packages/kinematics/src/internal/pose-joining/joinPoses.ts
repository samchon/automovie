import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseJoining } from "../../services/AutoMovieKinematicsPoseJoining";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { curveStretch } from "../least-work/curveStretch";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IPoseHolder } from "./IPoseHolder";
import type { IPoseState } from "./IPoseState";
import { findPieces } from "./findPieces";
import { findPoseHolder } from "./findPoseHolder";
import { hasAttitudeBelow } from "./hasAttitudeBelow";
import { holdParted } from "./holdParted";
import { orderKnots } from "./orderKnots";
import { readPoseState } from "./readPoseState";
import { settleEnd } from "./settleEnd";
import { subtractBase } from "./subtractBase";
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
 * @reference [Lee and Shin, SIGGRAPH 1999](https://doi.org/10.1145/311535.311539): hierarchical displacement curves joined over solved poses.
 * @reference [Klampt](https://github.com/krishauser/Klampt): cubic interpolation whose endpoint slopes satisfy constraints.
 * @reference [Kovar, Schreiner, and Gleicher, SCA 2002](https://doi.org/10.1145/545261.545277): zero-rate correction fade over a finite span.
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

  const below = base ? findPieces.prepare(base) : null;
  const joined: IAutoMovieResolvedPieces[] = [];
  const indices = unknowns.length > 1
    ? new Map<IAutoMovieResolvedPose, Map<number, IAutoMovieResolvedPose.IBody>>()
    : null;
  const bodyAt = (pose: IAutoMovieResolvedPose, body: number) => {
    if (!indices) return pose.bodies.find((one) => one.body === body);
    let index = indices.get(pose);
    if (!index) {
      index = new Map();
      for (const one of pose.bodies) if (!index.has(one.body)) index.set(one.body, one);
      indices.set(pose, index);
    }
    return index.get(body);
  };
  const supports = unknowns.map(({ root, body }) =>
    root ? findPoseHolder(staging, body, holders[body]!) : null);
  const carried = new Map<number, number[]>();
  if (indices)
    supports.forEach((holder, index) => {
      if (!holder) return;
      const group = carried.get(holder.body);
      if (group) group.push(index);
      else carried.set(holder.body, [index]);
    });

  // Group links only for the bodies present on this side of this knot.
  // Retain the requested frames and velocities, not the entire rig per knot.
  type Placed = { readonly frame: Float64Array; readonly velocity: Float64Array };
  const placed = new Map<IAutoMovieResolvedPose, Map<number, Map<number, Placed>>>();
  const sharedPlacement = (
    pose: IAutoMovieResolvedPose,
    carrier: IAutoMovieResolvedPose.IBody,
    link: number,
  ): Placed | undefined => {
    const group = carried.get(carrier.body);
    if (!group || group.length < 2) return undefined;
    let bodies = placed.get(pose);
    if (!bodies) {
      bodies = new Map();
      placed.set(pose, bodies);
    }
    const seen = bodies.get(carrier.body);
    if (seen) return seen.get(link);
    const values = new Map<number, Placed>();
    bodies.set(carrier.body, values);
    const links = new Set<number>();
    let users = 0;
    for (const index of group)
      if (bodyAt(pose, unknowns[index]!.body)) {
        links.add(supports[index]!.link);
        ++users;
      }
    if (users < 2) return undefined;
    const result = AutoMovieKinematicsTreeSweep.sweep({
      rig: staging.bodies[carrier.body]!.rig,
      pose: carrier,
      want: { links: Int32Array.from(links), velocities: true },
    });
    // An individual request must receive its own findings in the original order.
    if (!result.success || result.warnings?.length) return undefined;
    const { frames, velocities } = result.value;
    for (const at of links)
      values.set(at, {
        frame: frames.slice(7 * at, 7 * at + 7),
        velocity: velocities!.slice(6 * at, 6 * at + 6),
      });
    return values.get(link);
  };

  for (const [index, unknown] of unknowns.entries()) {
    const { id, rig } = staging.bodies[unknown.body]!;
    let relation: number = holders[unknown.body]!;
    let holder: IPoseHolder | null | undefined = supports[index];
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

    const free: boolean = unknown.root && !hasAttitudeBelow(below?.byBody.get(unknown.body) ?? null, unknown.body);
    const states: IBodyKnot[] = [];
    const ahead: number = unknown.root ? 7 : 0;
    const width = ahead + unknown.coordinates.length;
    const sample = below ? {
      values: new Float64Array(width),
      rates: new Float64Array(width),
      interior: new Uint8Array(width),
      right: null,
    } : null;
    let relative: Float64Array | undefined;
    let first: IAutoMovieResolvedPose.IBody | undefined;
    for (const knot of knots) {
      if (sample) sample.right = null;
      const read = (pose: IAutoMovieResolvedPose): IPoseState | null =>
        readPoseState(props, unknown, holder!, pose, knot.second, told, bodyAt, sharedPlacement);
      const count: number = told.length;
      const after: IPoseState | null = read(knot.after);
      // One pose has one holder sweep. The base and the sign of the attitude
      // may differ across the knot. Keep findings in their original side order.
      const earlier: IAutoMovieResolvedPose = knot.before ?? knot.after;
      const shared: IPoseState | null = after && earlier === knot.after && count === told.length
        ? { values: after.values.slice(), rates: after.rates.slice() }
        : null;
      const start = after
        ? subtractBase(
            after,
            props,
            below,
            unknown,
            relation,
            knot.second,
            "right",
            told,
            sample,
          )
        : undefined;
      const left: IPoseState | null = shared ?? read(earlier);
      if (left)
        subtractBase(left, props, below, unknown, relation, knot.second, "left", told, sample, relative);
      if (!after) continue;
      relative = start;
      const before: IPoseState = left ?? after;
      if (free) {
        const earlier: IPoseState | undefined = states[states.length -
          1]?.after;
        if (earlier) faceAlike(before, earlier);
        faceAlike(after, before);
      }
      const from = bodyAt(knot.after, unknown.body);
      first ??= from;
      const to = earlier === knot.after ? from : bodyAt(earlier, unknown.body);
      states.push({ second: knot.second, before, after, from, to });
    }
    if (states.length === 0) continue;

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
    const times: Float64Array = still
      ? Float64Array.of(states[0]!.second, states[0]!.second + 1)
      : new Float64Array(states.length);
    if (!still)
      for (let i = 0; i < states.length; ++i) times[i] = states[i]!.second;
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
            if (below && kind === "scalar") {
              const axis = unknown.coordinates[from - ahead]!;
              const { least, most } = rig.coordinates[axis]!;
              const left = states[piece]!.from;
              const right = states[piece + 1]!.to;
              const value = left?.values[axis];
              if ((value === least || value === most) && left?.rates?.[axis] === 0 &&
                right?.rates?.[axis] === 0 && Object.is(right.values[axis], value) &&
                cancelBelow(coefficients, at, below, unknown.body, axis, value,
                  times[0]!, times[piece]!, times[piece + 1]!)) continue;
            }
            const seconds = times[piece + 1]! - times[piece]!;
            const value = start.values[from + c]!;
            const rate = start.rates[from + c]!;
            const lastRate = end.rates[from + c]!;
            // Fresh coefficients already contain +0. With two resting ends
            // the cubic numerator retains -0 only when both rates are -0.
            if (
              rate === 0 &&
              lastRate === 0 &&
              Object.is(value, end.values[from + c]) &&
              // Subtracting two overflowed endpoints would not give zero.
              Math.abs(value) < Infinity &&
              seconds > 0
            ) {
              coefficients[at] = value;
              coefficients[at + 1] = rate;
              coefficients[at + 3] = rate + lastRate;
              continue;
            }
            AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
              coefficients,
              at,
              seconds,
              value,
              rate,
              end.values[from + c]!,
              lastRate,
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
      interval: { start: states[0]!.second, end: states[states.length - 1]!.second },
      holder: relation,
      place: unknown.root ? write("place", 3, 0) : null,
      attitude: unknown.root ? write("attitude", 4, 3) : null,
      coordinates,
      still: base ? new Float64Array(coordinates.length) : first!.values.slice(),
      ...(!base && holdParted(first!, states[0]!.second)),
    });
  }
  return answerWith(joined, told);
}

/** What a body does at one second, on both of its sides. */
interface IBodyKnot {
  readonly second: number;
  readonly before: IPoseState;
  readonly after: IPoseState;
  /** Original outgoing and incoming sides, absent at an introduced fade boundary. */
  readonly from?: IAutoMovieResolvedPose.IBody;
  readonly to?: IAutoMovieResolvedPose.IBody;
}

/**
 * The Hermite difference on one cubic is the constant minus that cubic.
 * Subtract its coefficients directly so a second fit cannot leave a small
 * outward acceleration. Keep any intervening bend in the base.
 */
function cancelBelow(
  out: Float64Array,
  offset: number,
  base: ReturnType<typeof findPieces.prepare>,
  body: number,
  axis: number,
  value: number,
  begin: number,
  start: number,
  end: number,
): boolean {
  const part = base.at(body, start, "right");
  const curve = part?.coordinates[axis];
  if (!part || !curve || curve.repeats || end > part.interval.end ||
    base.at(body, end, "left") !== part ||
    start < curve.times[0]! || end > curve.times.at(-1)!) return false;
  // Folding cuts the base at the start of the correction before translating
  // it to the knot. A second translation need not give the same coefficients.
  const { piece } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(curve.times, start, "right");
  if (begin < start && begin > curve.times[piece]!) return false;
  const below = curveStretch(curve, { start, end });
  if (!below) return false;
  const c = below.coefficients;
  const shift = value - c[0]!;
  if (!Object.is(shift + c[0]!, value)) return false;
  out[offset] = shift;
  out[offset + 1] = -c[1]!;
  out[offset + 2] = -c[2]!;
  out[offset + 3] = -c[3]!;
  return true;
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
