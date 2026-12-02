import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { limitMonotoneTangents } from "./limitMonotoneTangents";
import { refuseTrajectory } from "./refuseTrajectory";

/*
 * A timed trajectory interpolates the samples with continuous position and
 * velocity. Equal consecutive marks keep a constant position and the arrival
 * facing, or the departure facing at the start. A moving root faces along its
 * velocity. A dwell admits a restart when its one-sided directions agree.
 * Moved from the archetype trajectory (#4329, K6) with its arithmetic unchanged,
 * so a timed trajectory plans to the same bits; it now also publishes the
 * tangential acceleration, the grade, the curvature's rate from each cubic's
 * constant jerk, and the knots where the cubic pieces meet with different
 * curvature, since a cubic Hermite path is continuous only in velocity.
 */
export namespace motionTrajectoryTimed {
  /*
   * Pieces each sample interval is cut into for the arc-length table and the
   * bend scan.
   */
  export const PIECES: number = 16;

  /*
   * Gauss-Legendre nodes on [-1, 1] and their weights, five points: exact for
   * polynomials to degree nine.
   */
  export const GAUSS: readonly (readonly [number, number])[] = [
    [0, 128 / 225],
    [
      -Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3,
      (322 + 13 * Math.sqrt(70)) / 900,
    ],
    [
      Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3,
      (322 + 13 * Math.sqrt(70)) / 900,
    ],
    [
      -Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3,
      (322 - 13 * Math.sqrt(70)) / 900,
    ],
    [
      Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3,
      (322 - 13 * Math.sqrt(70)) / 900,
    ],
  ];

  /*
   * A timed trajectory made ready to sample, as
   * `AutoMovieEngineMotionTrajectoryPlanner.timed` documents it; refuses through
   * `refuseTrajectory`.
   */
  export function plan(
    samples: readonly IAutoMovieMotionTrajectory.ISample[],
  ): IAutoMovieMotionTrajectory.IPlan {
    if (samples.length < 2)
      refuseTrajectory(
        "samples",
        samples.length,
        "a timed trajectory needs two samples",
        FIX,
      );
    samples.forEach(
      (sample: IAutoMovieMotionTrajectory.ISample, i: number): void => {
        if (i > 0 && sample.time <= samples[i - 1]!.time)
          refuseTrajectory(
            `samples[${i}].seconds`,
            sample.time,
            `a sample's second must come after ${samples[i - 1]!.time}`,
            FIX,
          );
      },
    );

    // Each sample's point and the tangent of the parabola through it and its neighbours.
    const n: number = samples.length;
    const times: number[] = samples.map(
      (s: IAutoMovieMotionTrajectory.ISample): number => s.time,
    );
    const points: IAutoMovieVector3[] = samples.map(
      (s: IAutoMovieMotionTrajectory.ISample): IAutoMovieVector3 => ({
        x: s.x,
        y: s.y ?? 0,
        z: s.z,
      }),
    );
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const held: boolean[] = points
      .slice(1)
      .map((next: IAutoMovieVector3, i: number): boolean => {
        const from: IAutoMovieVector3 = points[i]!;
        return from.x === next.x && from.y === next.y && from.z === next.z;
      });
    function chord(i: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(points[i + 1]!, points[i]!),
        1 / (times[i + 1]! - times[i]!),
      );
    }
    const parabolas: readonly IAutoMovieVector3[] = points.map(
      (_: IAutoMovieVector3, i: number): IAutoMovieVector3 => {
        if (held[i - 1] || held[i]) return zero;
        if (n === 2) return chord(0);
        if (i === 0) {
          const h0: number = times[1]! - times[0]!;
          const h1: number = times[2]! - times[1]!;
          return AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.scale(chord(0), 2 * h0 + h1),
              AutoMovieEngineVector3.scale(chord(1), h0),
            ),
            1 / (h0 + h1),
          );
        }
        if (i === n - 1) {
          const h0: number = times[n - 2]! - times[n - 3]!;
          const h1: number = times[n - 1]! - times[n - 2]!;
          return AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.scale(chord(n - 2), 2 * h1 + h0),
              AutoMovieEngineVector3.scale(chord(n - 3), h1),
            ),
            1 / (h0 + h1),
          );
        }
        const before: number = times[i]! - times[i - 1]!;
        const after: number = times[i + 1]! - times[i]!;
        return AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(chord(i - 1), after),
            AutoMovieEngineVector3.scale(chord(i), before),
          ),
          1 / (before + after),
        );
      },
    );

    // Fritsch and Carlson's monotone limit: a start out of a hold never overshoots backward.
    const tangents: readonly IAutoMovieVector3[] = limitMonotoneTangents(
      times,
      points,
      held,
      parabolas,
    );
    const first: number = times[0]!;
    const last: number = times[n - 1]!;

    // A heading for every second: the velocity's, or, at rest, the chord's the root rests on, the nearest moving chord, or the start's facing of +Z.
    const chordHeadings: readonly number[] = held.map(
      (_: boolean, i: number): number => {
        for (let step: number = 0; step < n - 1; step++)
          for (const j of [i - step, i + step]) {
            if (j < 0 || j > n - 2) continue;
            const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
              points[j + 1]!,
              points[j]!,
            );
            if (Math.hypot(d.x, d.z) > 1e-9)
              return Math.atan2(d.x, d.z) / DEGREE;
          }
        return 0;
      },
    );
    // At a zero tangent, the one-sided velocity direction tends to the
    // acceleration leaving the start or to the negated acceleration at arrival.
    function boundaryDirection(i: number, leaving: boolean): IAutoMovieVector3 {
      const duration: number = times[i + 1]! - times[i]!;
      const displacement: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        points[i + 1]!,
        points[i]!,
      );
      const limit: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(displacement, 3),
        AutoMovieEngineVector3.scale(tangents[leaving ? i + 1 : i]!, duration),
      );
      if (Math.hypot(limit.x, limit.z) > 1e-9) return limit;
      if (Math.hypot(displacement.x, displacement.z) > 1e-9)
        return displacement;
      const heading: number = chordHeadings[i]! * DEGREE;
      return { x: Math.sin(heading), y: 0, z: Math.cos(heading) };
    }
    const firstMotion: number = held.findIndex(
      (paused: boolean): boolean => !paused,
    );
    const startDirection: IAutoMovieVector3 =
      firstMotion > 0
        ? boundaryDirection(firstMotion, true)
        : { x: 0, y: 0, z: 1 };
    // The direction each held interval keeps, by its index: the one the root
    // arrived by, or the start's.
    const holdDirections: readonly (IAutoMovieVector3 | undefined)[] =
      held.reduce(
        (
          directions: readonly (IAutoMovieVector3 | undefined)[],
          still: boolean,
          i: number,
        ): readonly (IAutoMovieVector3 | undefined)[] => [
          ...directions,
          !still
            ? undefined
            : i === 0
              ? startDirection
              : (directions[i - 1] ?? boundaryDirection(i - 1, false)),
        ],
        [],
      );
    held.forEach((still: boolean, i: number): void => {
      const held: IAutoMovieVector3 | undefined = holdDirections[i - 1];
      if (still || i <= firstMotion || held === undefined) return;
      const before: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(held);
      const after: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        boundaryDirection(i, true),
      );
      if (AutoMovieEngineVector3.distance(before, after) > 1e-8)
        refuseTrajectory(
          "samples[" + i + "]",
          samples[i],
          "the departure changes the trajectory facing after a hold at " +
            times[i] +
            " s",
          "give the stop a common approach and departure direction or author a continuous turn",
        );
    });
    function facingOf(direction: IAutoMovieVector3): IFacing {
      return {
        heading: Math.atan2(direction.x, direction.z) / DEGREE,
        climb:
          Math.atan2(direction.y, Math.hypot(direction.x, direction.z)) /
          DEGREE,
      };
    }

    // The facing each interval keeps where its root stands: its hold's, else
    // its chord's.
    const stands: readonly IFacing[] = chordHeadings.map(
      (heading: number, i: number): IFacing =>
        holdDirections[i] === undefined
          ? { heading, climb: 0 }
          : facingOf(holdDirections[i]),
    );
    // The same at an interval's first second, which a hold before it ends at.
    const arrives: readonly IFacing[] = stands.map(
      (facing: IFacing, i: number): IFacing =>
        holdDirections[i] === undefined && holdDirections[i - 1] !== undefined
          ? facingOf(holdDirections[i - 1]!)
          : facing,
    );

    // Position, velocity, acceleration and jerk inside an interval.
    const intervals: readonly ((u: number) => IEvaluation)[] = held.map(
      (still: boolean, i: number): ((u: number) => IEvaluation) => {
        if (still)
          return (): IEvaluation => ({
            point: points[i]!,
            velocity: zero,
            acceleration: zero,
            jerk: zero,
            interval: i,
          });
        const h: number = times[i + 1]! - times[i]!;
        const mix = prepareMix(
          points[i]!,
          AutoMovieEngineVector3.scale(tangents[i]!, h),
          points[i + 1]!,
          AutoMovieEngineVector3.scale(tangents[i + 1]!, h),
        );
        const first: number = 1 / h;
        const second: number = 1 / (h * h);
        const jerk: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          mix(12, 6, -12, 6),
          1 / (h * h * h),
        );
        return (u: number): IEvaluation => {
          const u2: number = u * u;
          const u3: number = u2 * u;
          return {
            point: mix(
              2 * u3 - 3 * u2 + 1,
              u3 - 2 * u2 + u,
              -2 * u3 + 3 * u2,
              u3 - u2,
            ),
            velocity: AutoMovieEngineVector3.scale(
              mix(
                6 * u2 - 6 * u,
                3 * u2 - 4 * u + 1,
                -6 * u2 + 6 * u,
                3 * u2 - 2 * u,
              ),
              first,
            ),
            acceleration: AutoMovieEngineVector3.scale(
              mix(12 * u - 6, 6 * u - 4, -12 * u + 6, 6 * u - 2),
              second,
            ),
            jerk,
            interval: i,
          };
        };
      },
    );
    // Each interval with its seconds, its evaluator and its facings, joined
    // once where all of them are known.
    const spans: readonly ISpan[] = intervals.map(
      (evaluate: (u: number) => IEvaluation, i: number): ISpan => ({
        start: times[i]!,
        end: times[i + 1]!,
        still: held[i]!,
        evaluate,
        stands: stands[i]!,
        arrives: arrives[i]!,
        beside: held[i - 1] === true || held[i + 1] === true,
      }),
    );
    const clamp = (t: number): number => Math.max(first, Math.min(last, t));
    const locate: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        n,
        (index: number): number => times[index]!,
        "next",
      );
    function evaluate(t: number): IEvaluation {
      const inside: number = clamp(t);
      const span: ISpan = spans[locate(inside)]!;
      return span.evaluate((inside - span.start) / (span.end - span.start));
    }
    function speedAt(t: number): number {
      return AutoMovieEngineVector3.length(evaluate(t).velocity);
    }
    // The signed curvature seen from above, zero where the root stands.
    function curvatureOf(at: IEvaluation): number {
      const v: IAutoMovieVector3 = at.velocity;
      const a: IAutoMovieVector3 = at.acceleration;
      const ground: number = Math.hypot(v.x, v.z);
      return ground > 1e-9
        ? (a.x * v.z - a.z * v.x) / (ground * ground * ground)
        : 0;
    }

    // The arc length at the end of every piece, by Gauss-Legendre quadrature of the speed.
    function integrate(start: number, end: number): number {
      const half: number = (end - start) / 2;
      const middle: number = (end + start) / 2;
      let sum: number = 0;
      for (const [node, weight] of GAUSS)
        sum += weight * speedAt(middle + half * node);
      return sum * half;
    }
    const knots: number[] = [];
    for (let i: number = 0; i < n - 1; i++)
      for (let k: number = 0; k < PIECES; k++)
        knots.push(times[i]! + ((times[i + 1]! - times[i]!) * k) / PIECES);
    knots.push(times[n - 1]!);
    // Each piece's first second and the arc length before it.
    const pieces: IPiece[] = [{ time: knots[0]!, arc: 0 }];
    for (let k: number = 1; k < knots.length; k++)
      pieces.push({
        time: knots[k]!,
        arc: pieces[k - 1]!.arc + integrate(pieces[k - 1]!.time, knots[k]!),
      });
    const total: number = pieces[pieces.length - 1]!.arc;
    const locatePiece: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        pieces.length,
        (index: number): number => pieces[index]!.time,
        "next",
      );
    function distanceAt(t: number): number {
      const inside: number = clamp(t);
      const piece: IPiece = pieces[locatePiece(inside)]!;
      return piece.arc + integrate(piece.time, inside);
    }

    const yawed: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    const pitched: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
    function state(t: number): IAutoMovieMotionTrajectory.IState {
      const at: IEvaluation = evaluate(t);
      const v: IAutoMovieVector3 = at.velocity;
      const a: IAutoMovieVector3 = at.acceleration;
      const ground: number = Math.hypot(v.x, v.z);
      const moving: boolean = ground > 1e-9;

      // A moving root, or one leaving a hold, faces its velocity; a held one
      // its hold's facing, also at the second the hold ends; else its chord.
      const span: ISpan = spans[at.interval]!;
      const facing: IFacing =
        moving || (span.beside && ground > 0)
          ? facingOf(v)
          : t === span.start
            ? span.arrives
            : span.stands;
      const yaw: IAutoMovieQuaternion = yawed(facing.heading);
      const climb: number = facing.climb;
      const distance: number = distanceAt(t);
      const speed: number = AutoMovieEngineVector3.length(v);
      const curvature: number = curvatureOf(at);
      // κ = c / g³ with c = (a × v)_y and g the ground speed, so with P = (v ·
      // a)_ground = g g', κ' = c' / g³ − 3 c P / g⁵ and κ'' = c'' / g³ − 6 c' P
      // / g⁵ − 3 c P' / g⁵ + 15 c P² / g⁷ in time; the cubic's jerk is
      // constant, so c' = (j × v)_y and c'' = (j × a)_y. Per metre, κ_s = κ' /
      // v and κ_ss = (κ'' − κ_s a) / v².
      const j: IAutoMovieVector3 = at.jerk;
      const g3: number = ground * ground * ground;
      const P: number = v.x * a.x + v.z * a.z;
      const c1: number = j.x * v.z - j.z * v.x;
      const turning: number = moving
        ? c1 / g3 - (3 * curvature * P) / (ground * ground)
        : 0;
      const bending: number = moving
        ? (j.x * a.z - j.z * a.x) / g3 -
          (6 * c1 * P) / (g3 * ground * ground) -
          (3 * curvature * (a.x * a.x + a.z * a.z + v.x * j.x + v.z * j.z)) /
            (ground * ground) +
          (15 * curvature * P * P) / (ground * ground * ground * ground)
        : 0;
      const inside: boolean = clamp(t) === t;
      const along: number =
        inside && speed > 0 ? AutoMovieEngineVector3.dot(a, v) / speed : 0;
      return {
        distance,
        speed,
        acceleration: along,
        // The rate of the speed's rate (v · a) / v: ((a · a) + (v · j)) / v −
        // (v · a)² / v³.
        jerk:
          inside && speed > 0
            ? (AutoMovieEngineVector3.dot(a, a) +
                AutoMovieEngineVector3.dot(v, j)) /
                speed -
              (along * along) / speed
            : 0,
        progress: distance,
        grade: moving ? v.y / ground : 0,
        curvature,
        curvatureRate: moving ? turning / speed : 0,
        curvatureSecond: moving
          ? (bending - (turning / speed) * along) / (speed * speed)
          : 0,
        reverse: false,
        placement: {
          translation: { ...at.point },
          rotation:
            climb === 0
              ? yaw
              : AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(yaw, pitched(-climb)),
                ),
          scale: { x: 1, y: 1, z: 1 },
        },
      };
    }

    // Each interval's hardest bend and worst balance on the piece grid, and the fastest speed.
    const bends: IAutoMovieMotionTrajectory.IBend[] = [];
    let peak: number = 0;
    for (const [i, span] of spans.entries()) {
      let sharpest: IAutoMovieMotionTrajectory.IState | null = null;
      let sharpestTime: number = span.start;
      let pulling: IAutoMovieMotionTrajectory.IState | null = null;
      let pullingTime: number = span.start;
      for (let k: number = 0; k <= PIECES; k++) {
        const time: number =
          span.start + ((span.end - span.start) * k) / PIECES;
        const s: IAutoMovieMotionTrajectory.IState = state(time);
        peak = Math.max(peak, s.speed);
        if (
          sharpest === null ||
          Math.abs(s.curvature) > Math.abs(sharpest.curvature)
        ) {
          sharpest = s;
          sharpestTime = time;
        }
        if (
          pulling === null ||
          s.speed * s.speed * Math.abs(s.curvature) >
            pulling.speed * pulling.speed * Math.abs(pulling.curvature)
        ) {
          pulling = s;
          pullingTime = time;
        }
      }
      const addBend = (
        worst: IAutoMovieMotionTrajectory.IState,
        time: number,
      ): void => {
        if (Math.abs(worst.curvature) > 0)
          bends.push({
            radiusField: `samples[${i}]`,
            speedField: `samples[${i}]`,
            radius: 1 / Math.abs(worst.curvature),
            speed: worst.speed,
            time: time,
          });
      };
      addBend(sharpest!, sharpestTime);
      addBend(pulling!, pullingTime);
    }

    // The interior knots where the cubic pieces meet with different curvature.
    const steps: IAutoMovieMotionTrajectory.IStep[] = [];
    for (let i: number = 1; i < n - 1; i++) {
      if (spans[i - 1]!.still || spans[i]!.still) continue;
      const left: IEvaluation = spans[i - 1]!.evaluate(1);
      const right: IEvaluation = spans[i]!.evaluate(0);
      const before: number = curvatureOf(left);
      const after: number = curvatureOf(right);
      if (before !== after)
        steps.push({
          field: `samples[${i}]`,
          distance: pieces[i * PIECES]!.arc,
          time: times[i]!,
          before,
          after,
          speed: AutoMovieEngineVector3.length(right.velocity),
        });
    }

    // Newton's method on the arc length, inside the piece that holds the distance.
    const locateArc: (distance: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        pieces.length,
        (index: number): number => pieces[index]!.arc,
        "previous",
      );
    function when(distance: number): number {
      if (distance > total) return last;
      const d: number = Math.max(0, distance);
      const at: number = locateArc(d);
      const low: IPiece = pieces[at]!;
      const high: IPiece = pieces[at + 1]!;
      let left: number = low.time;
      let right: number = high.time;
      let t: number =
        high.arc > low.arc
          ? left + ((right - left) * (d - low.arc)) / (high.arc - low.arc)
          : left;
      for (let step: number = 0; step < 50; step++) {
        const error: number = distanceAt(t) - d;
        if (Math.abs(error) < 1e-12) break;
        if (error > 0) right = t;
        else left = t;
        const speed: number = speedAt(t);
        const next: number =
          speed > 1e-12 ? t - error / speed : (left + right) / 2;
        t = next > left && next < right ? next : (left + right) / 2;
      }
      return t;
    }

    return {
      kind: "plan",
      trajectory: { kind: "timed", samples },
      length: total,
      end: last,
      peak,
      instants: [
        { time: first, label: "depart" },
        { time: last, label: "stop" },
      ],
      bends,

      // A timed trajectory is samples, not legs.
      legSpans: [],
      steps,
      easements: [],
      knots,
      profile: null,
      when,
      at: state,
    };
  }

  interface IEvaluation {
    point: IAutoMovieVector3;
    velocity: IAutoMovieVector3;
    acceleration: IAutoMovieVector3;
    jerk: IAutoMovieVector3;
    interval: number;
  }

  /*
   * One interval between two samples: its seconds, its evaluator, the facings
   * it keeps where its root stands and at its first second, and whether a hold
   * lies beside it.
   */
  interface ISpan {
    start: number;
    end: number;
    still: boolean;
    evaluate: (u: number) => IEvaluation;
    stands: IFacing;
    arrives: IFacing;
    beside: boolean;
  }
}

/*
 * A reader of an interval's two points and two tangents, each scaled by its
 * coefficient and added.
 */
function prepareMix(
  p0: IAutoMovieVector3,
  m0: IAutoMovieVector3,
  p1: IAutoMovieVector3,
  m1: IAutoMovieVector3,
): (a: number, b: number, c: number, d: number) => IAutoMovieVector3 {
  return (a: number, b: number, c: number, d: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(p0, a),
        AutoMovieEngineVector3.scale(m0, b),
      ),
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(p1, c),
        AutoMovieEngineVector3.scale(m1, d),
      ),
    );
}

/* Radians per degree. */
const DEGREE: number = Math.PI / 180;

/* One piece of the arc-length table: its first second and the arc before it. */
interface IPiece {
  time: number;
  arc: number;
}

/* What mends samples that make no timed trajectory. */
const FIX: string =
  "give at least two samples of points at strictly increasing seconds";

/*
 * Which way a trajectory's root faces: its heading about `+Y` and its climb, both
 * degrees.
 */
interface IFacing {
  /* Degrees about `+Y` from `+Z`, positive toward `+X`. */
  heading: number;

  /* Degrees above the floor, positive climbing. */
  climb: number;
}
