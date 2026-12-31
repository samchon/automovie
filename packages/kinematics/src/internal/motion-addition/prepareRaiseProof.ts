import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { PROOF_LIMITS } from "../curve-writing/PROOF_LIMITS";
import { quadraticError } from "../curve-writing/quadraticError";
import { standCurve } from "../curve-writing/standCurve";
import { FRAME_MOTION_PASSES } from "../frame-moving/FRAME_MOTION_PASSES";
import type { IMoving } from "../frame-moving/IMoving";
import { boundApart } from "../frame-moving/boundApart";
import { boundFrames } from "../frame-moving/boundFrames";
import { frameMotion } from "../frame-moving/frameMotion";
import { turnGap } from "../frame-moving/turnGap";
import { frameBends } from "../frame-owners/frameBends";
import { comparedFrames } from "../least-work/comparedFrames";
import { standingFrame } from "../least-work/standingFrame";
import type { RateBound } from "../mass-movement/RateBound";
import { secondsWithin } from "../schedule-setting/secondsWithin";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { IUnprovedRaise } from "./IUnprovedRaise";

type IMoved = AutoMovieKinematicsStatementMeasuring.IMoved;

/** Tells whether an addition is followed only in part somewhere in a time, so that nothing is to be proved of it. */
type ISpares = (statement: number, start: number, end: number) => boolean;

/**
 * Prepare to bound a raised movement between the seconds at which its poses were solved.
 *
 * Each led frame is compared with where its addition wants it, and each held link with the movement below. The
 * joined joints are cubics between two of their knots, so the rates of the links bound what the four values at two seconds
 * leave open between them. Jerk also bounds the velocity error between matching endpoint velocities.
 * A span that stays open is halved a few times. When the rates are missing,
 * compare the original targets at both ends and inside the span. This reads the joined movement
 * and returns a missed second to the solver without solving here.
 *
 * @param run A time in which no root changes its holder.
 * @param base The movement below over that time.
 * @returns Takes the joined movement and lists the spans that stay open.
 */
export function prepareRaiseProof(
  { staging, seconds }: Pick<AutoMovieKinematicsMotionAddition.IRaising, "staging" | "seconds">,
  { moved, bounds }: Pick<AutoMovieKinematicsMotionAddition.IRaisedPart, "moved"> & {
    readonly bounds: AutoMovieKinematicsMotionAddition.IRaisedBounds;
  },
  held: AutoMovieKinematicsMotionAddition.IRaising["held"],
  run: IAutoMovieMotionInterval,
  base: readonly IAutoMovieResolvedPieces[],
): (joined: readonly IAutoMovieResolvedPieces[], spares: ISpares) => readonly IUnprovedRaise[] {
  const { distance, angle, time } = staging.staging.tolerance;
  const limits = { place: distance, turn: turnGap(AutoMovieGeometryMath.radians(angle)) } as const;
  const edges: readonly number[] = secondsWithin(run, [
    ...bounds.knots,
    ...held.flatMap(({ interval }) => [interval.start, interval.end]),
  ]);

  // Between two edges the same frames are asked for, so the edges name all of them.
  const leads: Map<string, number> = new Map();
  const frames: IAutoMovieResolvedFrame[] = [];
  let named: number = -1;
  for (const second of edges)
    for (const side of ["left", "right"] as const)
      for (const one of moved(second, side)) {
        if (leads.has(nameOf(one))) continue;
        if (named === -1) named = one.statement;
        leads.set(nameOf(one), frames.length);
        frames.push(comparedFrames(staging.statements[one.statement]!, one)[1]);
      }
  const links: Map<string, { readonly index: number; readonly intervals: IAutoMovieMotionInterval[] }> = new Map();
  const linkFrames: IAutoMovieResolvedFrame[] = [];
  for (const { body, link, interval } of held) {
    const key: string = `${body}/${link}`;
    const known = links.get(key);
    if (known !== undefined) {
      known.intervals.push(interval);
      continue;
    }
    links.set(key, { index: linkFrames.length, intervals: [interval] });
    linkFrames.push({ type: "fixed", body, link, site: -1, transform: AutoMovieGeometryRigReadingOperations.IDENTITY });
  }
  const below: IView = viewFrames(staging, seconds, base, linkFrames, run);

  return (joined, spares) => {
    // A held link still has to follow its original movement if the
    // active targets disappear on this side of an edge.
    if (frames.length === 0 && linkFrames.length === 0) return [];
    const above: IView = viewFrames(staging, seconds, joined, [...frames, ...linkFrames], run);
    const cuts: readonly number[] = secondsWithin(run, [...edges, ...above.cuts, ...below.cuts]);
    let unmet: number = 0;

    /** Compare both ends of a span and bound what lies between them. */
    const judge = (start: number, end: number): IJudged => {
      const wanted: readonly [readonly IMoved[], readonly IMoved[]] = [moved(start, "right"), moved(end, "left")];
      // A held link that leaves its place is told at the addition that moves it, or at the first one beside its time.
      const statement: number = wanted[0][0]?.statement ?? wanted[1][0]?.statement ?? named;
      const open: IJudged = { statement, worst: start, share: 0, state: "unbounded" };
      if (wanted[0].length !== wanted[1].length) return open;
      const [first, last] = [above.at(start, "right"), above.at(end, "left")];
      const rates: readonly RateBound[] = above.rates(start, end);
      const asked: readonly RateBound[] = bounds.rates(start, end);
      const pairs: IPair[] = [];
      for (const [index, one] of wanted[0].entries()) {
        if (spares(one.statement, start, end)) continue;
        const other: IMoved | undefined = wanted[1][index];
        if (other === undefined || nameOf(other) !== nameOf(one) || one.shift !== other.shift ||
          one.turn !== other.turn || asked[index] === undefined)
          return open;
        pairs.push({
          statement: one.statement,
          index: leads.get(nameOf(one))!,
          wanted: [{ at: one.at, velocity: one.velocity }, { at: other.at, velocity: other.velocity }],
          bound: asked[index]!,
          kinds: [...(one.shift ? ["place"] as const : []), ...(one.turn ? ["turn"] as const : [])],
        });
      }
      const holds: readonly number[] = [...links.values()].flatMap(({ index, intervals }) =>
        intervals.some((one) => one.start <= start && end <= one.end) ? [index] : []);
      if (holds.length > 0) {
        const [from, to] = [below.at(start, "right"), below.at(end, "left")];
        if (from === null || to === null) return open;
        const known: readonly RateBound[] = below.rates(start, end);
        for (const index of holds)
          pairs.push({
            statement, index: frames.length + index, wanted: [from[index]!, to[index]!], bound: known[index]!,
            kinds: ["place", "turn"],
          });
      }
      if (pairs.length === 0) return { ...open, state: "proved" };
      if (first === null || last === null) return open;

      const middle = start + (end - start) / 2;
      let targets: Map<number, readonly IMoved[]> | undefined;
      let judged: IJudged = { ...open, state: "proved" };
      for (const { statement: number, index, wanted: [from, to], bound, kinds } of pairs) {
        const own: RateBound = rates[index]!;
        if (own === null || bound === null) return open;
        if (own === "shorter" || bound === "shorter") {
          judged = { ...judged, state: "open" };
          continue;
        }
        const apart = boundApart([first[index]!, last[index]!], [from, to], [own, bound], end - start);
        for (const kind of kinds) {
          const within = apart[kind] <= limits[kind];
          if (!within) {
            // Three positions can be tighter than a bound on velocity drift.
            // Read the midpoint only if the remainder can fit.
            const gap = middle - start;
            const jerk = own[kind][3]! + bound[kind][3]!;
            const ends = Math.max(apart.ends[0]![kind], apart.ends[1]![kind]);
            const missAt = (second: number): number => {
              let target: IMoved["at"] | undefined;
              if (index >= frames.length)
                target = below.at(second, "right")?.[index - frames.length]?.at;
              else {
                targets ??= new Map();
                let list = targets.get(second);
                if (list === undefined) {
                  list = moved(second, "right");
                  targets.set(second, list);
                }
                const one = list.find((item) => leads.get(nameOf(item)) === index);
                if (one && (kind === "place" ? one.shift : one.turn)) target = one.at;
              }
              const frame = above.at(second, "right")?.[index]?.at;
              if (!frame || !target) return Infinity;
              const miss = kind === "place"
                ? AutoMovieGeometryVector3.distance(frame.position, target.position)
                : turnGap(AutoMovieGeometryQuaternion.angle(frame.rotation, target.rotation));
              if (miss / limits[kind] > judged.share)
                judged = { ...judged, statement: number, worst: second, share: miss / limits[kind] };
              return miss;
            };
            let covered = false;
            let centre: number | undefined;
            if (gap >= time && end - middle >= time && quadraticError(ends, jerk, gap, end - middle) <= limits[kind]) {
              centre = missAt(middle);
              covered = quadraticError(Math.max(ends, centre), jerk, gap, end - middle) <= limits[kind];
            }
            if (!covered) {
              const fourth = own[kind][4]! + bound[kind][4]!;
              const left = start + gap / 2;
              const right = middle + (end - middle) / 2;
              const step = left - start;
              if (step >= time && step > 0 && middle - left === step && right - middle === step &&
                  end - right === step && cubicError(ends, fourth, step) <= limits[kind]) {
                const worst = Math.max(ends, centre ?? missAt(middle), missAt(left), missAt(right));
                covered = cubicError(worst, fourth, step) <= limits[kind];
              }
            }
            if (!covered) judged = { ...judged, state: "open" };
          }
          for (const [side, miss] of apart.ends.entries()) {
            const share: number = miss[kind] / limits[kind];
            if (share > judged.share) judged = { ...judged, statement: number, worst: side === 0 ? start : end, share };
          }
        }
      }
      return judged;
    };

    const cover = (start: number, end: number, halved: number): IUnprovedRaise | null => {
      const { state, statement, worst, share } = judge(start, end);
      if (state === "proved") return null;
      const middle: number = start + (end - start) / 2;
      if (state === "unbounded" || halved === PROOF_LIMITS.halvings || unmet >= PROOF_LIMITS.unmet ||
        end - start < 2 * time || middle <= start || middle >= end) {
        ++unmet;
        // A changing projection may have no derivative bound. Ask its original
        // law away from the quarter grid before returning the worst solve site.
        const probe = start + (end - start) * (Math.SQRT2 / 4);
        let result: IUnprovedRaise = { start, end, statement, worst, share };
        const observe = (second: number, side: AutoMovieCompilerSide): void => {
          const actual = above.at(second, side);
          if (actual === null) return;
          if (links.size > 0) {
            const original = below.at(second, side);
            if (original !== null) for (const { index, intervals } of links.values()) {
              if (!intervals.some((hold) => hold.start <= start && end <= hold.end)) continue;
              const heldFrame = original[index]!.at;
              const raisedFrame = actual[frames.length + index]!.at;
              const miss = Math.max(
                AutoMovieGeometryVector3.distance(heldFrame.position, raisedFrame.position) / limits.place,
                turnGap(AutoMovieGeometryQuaternion.angle(heldFrame.rotation, raisedFrame.rotation)) / limits.turn,
              );
              if (miss > result.share) result = { start, end, statement, worst: second, share: miss };
            }
          }
          for (const one of moved(second, side)) {
            const index = leads.get(nameOf(one));
            if (index === undefined || spares(one.statement, start, end)) continue;
            const frame = actual[index]!.at;
            const miss = Math.max(
              one.shift ? AutoMovieGeometryVector3.distance(frame.position, one.at.position) / limits.place : 0,
              one.turn ? turnGap(AutoMovieGeometryQuaternion.angle(frame.rotation, one.at.rotation)) / limits.turn : 0,
            );
            if (miss > result.share)
              result = { start, end, statement: one.statement, worst: second, share: miss };
          }
        };
        if (state === "unbounded") {
          observe(start, "right");
          observe(end, "left");
        }
        if (probe - start >= time && end - probe >= time) observe(probe, "right");
        const later = end - (end - start) * (Math.SQRT2 / 4);
        if (later > probe && later - start >= time && end - later >= time) observe(later, "right");
        return result;
      }
      const before: IUnprovedRaise | null = cover(start, middle, halved + 1);
      const after: IUnprovedRaise | null = cover(middle, end, halved + 1);
      if (before === null || after === null) return before ?? after;
      const { statement: number, worst: second, share: miss } = after.share > before.share ? after : before;
      return { start: before.start, end: after.end, statement: number, worst: second, share: miss };
    };
    return cuts.slice(1).flatMap((end, index) => cover(cuts[index]!, end, 0) ?? []);
  };
}

/**
 * Interpolate the vector or matrix error at four successive quarter points,
 * using the last four for the last quarter. For nodes 0, 1, 2, 3 the product
 * of distances has magnitude at most one. On [0,1] only the weight of 2
 * can be negative, by at most 3/8. On [1,2] the two negative weights sum
 * to at least -1/8. Reflection covers [2,3], so 7/4 bounds the absolute sum.
 */
function cubicError(miss: number, fourth: number, step: number): number {
  const rest = fourth * step * step * step * step / 24;
  return (1 + BOUND_ROUNDING) * (1.75 * miss + rest) + Number.MIN_VALUE;
}

function nameOf({ statement, target }: Pick<IMoved, "statement" | "target">): string {
  return `${statement}/${target}`;
}

/** Read some frames of one movement and bound them between its knots. */
function viewFrames(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  movement: readonly IAutoMovieResolvedPieces[],
  frames: readonly IAutoMovieResolvedFrame[],
  run: IAutoMovieMotionInterval,
): IView {
  const timed = { staging, schedule: { seconds, phases: [], missed: [] }, passes: FRAME_MOTION_PASSES };
  const pieces: readonly IAutoMovieResolvedPieces[] = movement.map((one) => standRoot(staging, one));
  const bounds: ReturnType<typeof boundFrames> = boundFrames(timed, pieces, frames);
  const timeline = { ...timed, framePieces: bounds.framePieces };
  const known: Map<string, readonly IMoving[] | null> = new Map();
  return {
    cuts: [...frameBends(staging, seconds, pieces, frames, run, []), ...bounds.knots],
    at: (second, side) => {
      const key: string = `${side}/${second}`;
      let placed: readonly IMoving[] | null | undefined = known.get(key);
      if (placed === undefined) {
        const read = frameMotion(timeline, pieces, frames, second, side);
        placed = read.success ? read.value : null;
        known.set(key, placed);
      }
      return placed;
    },
    // One pass over a body serves the frames that are asked behind the first one, so they are asked in their order.
    rates: (start, end) => frames.map((_, index) => bounds.rates(index, start, end)),
  };
}

/** State the root of a body that no curve moves where its frame stands. */
function standRoot(
  staging: IAutoMovieResolvedStaging,
  piece: IAutoMovieResolvedPieces,
): IAutoMovieResolvedPieces {
  if (piece.place !== null && piece.attitude !== null) return piece;
  const stands: IAutoMovieRigidTransform | null = standingFrame(staging, {
    type: "fixed", body: piece.body, link: 0, site: -1, transform: AutoMovieGeometryRigReadingOperations.IDENTITY,
  });
  if (stands === null) return piece;
  const { position: { x, y, z }, rotation } = stands;
  return {
    ...piece,
    holder: -1,
    place: standCurve("place", [x, y, z], piece.interval),
    attitude: standCurve("attitude", [rotation.x, rotation.y, rotation.z, rotation.w], piece.interval),
  };
}

/** Some frames of one movement. */
interface IView {
  /** Seconds at which one of them can bend, in any order. */
  readonly cuts: readonly number[];

  /** Where they are and how they move at a second, or `null` where one of them has no place. */
  readonly at: (second: number, side: AutoMovieCompilerSide) => readonly IMoving[] | null;

  /** Bounds of all of them over a span without a cut. */
  readonly rates: (start: number, end: number) => readonly RateBound[];
}

/** A frame with where it has to be at both ends of a span. */
interface IPair {
  readonly statement: number;

  /** Its number among the frames of the joined movement. */
  readonly index: number;
  readonly wanted: Parameters<typeof boundApart>[1];
  readonly bound: RateBound;

  /** What is asked of it. */
  readonly kinds: readonly ("place" | "turn")[];
}

/** What is known of one span. */
interface IJudged extends Pick<IUnprovedRaise, "statement" | "worst" | "share"> {
  /** It is `unbounded` where no shorter span can be proved either. */
  readonly state: "proved" | "open" | "unbounded";
}
