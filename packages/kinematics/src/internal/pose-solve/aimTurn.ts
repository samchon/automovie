import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { frameOfLink } from "../frame-moving/frameOfLink";
import { placeFrame } from "../frame-reading/placeFrame";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { SETTLED } from "./SETTLED";
import { movePose } from "./movePose";
import { readState } from "./readState";

/**
 * Intersect the closed arcs of a single independent hinge. A projected
 * site, a squared distance and a direction cosine all have the form
 * c + a cos(t) + b sin(t). A range of the hinge's own value does not
 * repeat with the revolution, so it narrows the room instead. A turn that
 * meets every wish at the least departure is right for every order of
 * their ranks. Ambiguous departures stay with the ranked search.
 *
 * The stated bounds are intersected first. Several equalities agree only
 * to rounding, and a tangent bound can lose its single point to it. Where
 * nothing is left, each bound yields half of what still counts as settled.
 */
export function aimTurn(
  problem: IPoseProblem,
  start: IPoseState,
  body: number,
  first: number,
  last: number,
  direction: IAutoMovieVector3,
): IPoseState | null {
  if (problem.bends.length || problem.speeds.length || problem.posture ||
    problem.freedoms[0]!.comfort || start.ease.offsets[0] !== 0) return null;
  const swept = start.scene.placing.links[body];
  if (!swept) return null;
  const pivot = frameOfLink(swept.frames, first);
  const axis = AutoMovieGeometryQuaternion.rotateVector(pivot.rotation, direction);
  const { coordinate, scale } = problem.freedoms[0]!;
  const value = start.pose.bodies.find((one) => one.body === body)!.values[coordinate]!;
  const waves: IWave[] = [];
  const ranges: IBounds[] = [];

  /** Bound c + u · R(t) w, with only w carried by the hinge. */
  const swing = (u: IAutoMovieVector3, w: IAutoMovieVector3, c: number, bounds: IBounds): void => {
    const along = AutoMovieGeometryVector3.dot(w, axis);
    waves.push({
      ...bounds,
      a: AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(w, AutoMovieGeometryVector3.scale(axis, along)), u),
      b: AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.cross(axis, w), u),
      c: c + along * AutoMovieGeometryVector3.dot(u, axis),
    });
  };
  const carries = (frame: { readonly body: number; readonly link: number }): boolean =>
    frame.body === body && frame.link >= first && frame.link <= last;
  for (const statement of problem.statements)
    for (const ask of problem.ground.asks.get(statement)!) {
      if (ask.type === "values") {
        for (const { use, asked: { least, most } } of ask.values) {
          if (use.body !== body || use.coordinates.length !== 1 || use.coordinates[0] !== coordinate) return null;
          ranges.push({ least, most, tolerance: ask.tolerance.angle });
        }
        continue;
      }
      if (ask.type !== "hold" && ask.type !== "measure") return null;
      const reader = ask.type === "hold" ? ask : ask.reader;
      if (reader.type === "coordinate") {
        const { use } = reader;
        if (ask.type !== "measure" || use.body !== body || use.coordinates.length !== 1 ||
          use.coordinates[0] !== coordinate) return null;
        ranges.push({ least: ask.asked.least, most: ask.asked.most, tolerance: ask.tolerance });
        continue;
      }
      const from = reader.type === "hold" ? reader.a : reader.from;
      const to = reader.type === "hold" ? reader.b : reader.to;
      // Exactly one side turns. It can also be the frame whose axes measure the other one.
      if (from.type !== "fixed" || to.type !== "fixed" || carries(from) === carries(to)) return null;
      const reversed = carries(from);
      const one = placeFrame(start.scene.placing, from);
      const other = placeFrame(start.scene.placing, to);
      if (!one.success || !other.success) return null;
      const a = one.value.at;
      const b = other.value.at;
      const origin = AutoMovieGeometryVector3.subtract(a.position, pivot.position);
      const point = AutoMovieGeometryVector3.subtract(b.position, pivot.position);
      const project = (v: IAutoMovieVector3, bounds: IBounds): void => {
        const line = AutoMovieGeometryQuaternion.rotateVector(a.rotation, v);
        // Turning the measuring axes with their origin leaves that origin's own part constant.
        swing(reversed ? point : line, reversed ? line : point, -AutoMovieGeometryVector3.dot(line, origin), bounds);
      };
      if (ask.type === "hold") {
        if (ask.surfaces || ask.directions.slice(3).some((range) => range !== null)) return null;
        for (let i = 0; i < 3; ++i) {
          const range = ask.directions[i];
          if (!range) continue;
          if (range.type !== "range") return null;
          project(AXES[i]!, { least: range.least, most: range.most, tolerance: ask.tolerance.distance });
        }
        continue;
      }
      const bounds: IBounds = { least: ask.asked.least, most: ask.asked.most, tolerance: ask.tolerance };
      if (reader.type === "angle") {
        if (reader.about) return null;
        const u = AutoMovieGeometryQuaternion.rotateVector(a.rotation, reader.axisA);
        const w = AutoMovieGeometryQuaternion.rotateVector(b.rotation, reader.axisB);
        swing(reversed ? w : u, reversed ? u : w, 0, { ...bounds, of: "cosine" });
      } else if (reader.type === "distance" && reader.along) project(reader.along, bounds);
      else {
        const still = reversed ? point : origin;
        const arm = reversed ? origin : point;
        // The parts along the axis differ by a constant. Subtract them before squaring.
        const axial = AutoMovieGeometryVector3.scale(axis, AutoMovieGeometryVector3.dot(arm, axis));
        const centre = AutoMovieGeometryVector3.subtract(axial, still);
        const normal = AutoMovieGeometryVector3.subtract(arm, axial);
        waves.push({
          ...bounds, of: "square",
          a: 2 * AutoMovieGeometryVector3.dot(centre, normal),
          b: 2 * AutoMovieGeometryVector3.dot(centre, AutoMovieGeometryVector3.cross(axis, arm)),
          c: AutoMovieGeometryVector3.dot(centre, centre) + AutoMovieGeometryVector3.dot(normal, normal),
        });
      }
    }

  for (const slack of [0, SETTLED / 2]) {
    let least = start.box.least[0]!;
    let most = start.box.most[0]!;
    for (const range of ranges) {
      const spare = slack * range.tolerance;
      least = Math.max(least, (range.least - spare - value) / scale);
      most = Math.min(most, (range.most + spare - value) / scale);
    }
    const turn = nearestAllowed(waves, least, most, slack);
    if (turn === undefined) continue;
    if (turn === null || turn === 0) return null;
    const state = readState(problem, movePose(problem, start.pose, Float64Array.of(turn)), undefined, true);
    return !state.findings.length && state.misses.every((miss) => miss.most <= SETTLED) ? state : null;
  }
  return null;
}

/**
 * The turn nearest to 0 that keeps every wave within its bounds.
 *
 * With a slack only slivers are left, whose middle shares the rounding among
 * the bounds. `undefined` tells that nothing is left, `null` that both ways
 * are as near as each other or that a wave cannot be judged.
 */
function nearestAllowed(
  waves: readonly IWave[],
  low: number,
  high: number,
  slack: number,
): number | null | undefined {
  if (low > high) return undefined;
  const period = 2 * Math.PI;
  // Whatever the waves allow repeats within one revolution of the nearest end of the room.
  const near = low > 0 ? low : high < 0 ? high : 0;
  const least = Math.max(low, near - period);
  const most = Math.min(high, near + period);
  const edges: { at: number; step: number }[] = [];
  let required = 0;
  const add = (lo: number, hi: number): void => {
    const shift = period * Math.ceil((least - hi) / period);
    // At most three occurrences touch the two revolutions about the near end.
    for (let i = 0; i < 3; ++i) {
      const start = Math.max(least, lo + shift + i * period);
      const end = Math.min(most, hi + shift + i * period);
      if (start <= end) edges.push({ at: start, step: 1 }, { at: end, step: -1 });
    }
  };
  for (const wave of waves) {
    const { a, b, c } = wave;
    const bounds = boundWave(wave, slack);
    if (!bounds) return undefined;
    const [lo, hi] = bounds;
    const r = Math.sqrt(a * a + b * b);
    // The squares under the radius can pass the range of a number.
    if (r === Infinity) return null;
    if (lo > hi || lo > c + r || hi < c - r) return undefined;
    if (lo <= c - r && hi >= c + r) continue;
    const phase = AutoMovieGeometryMath.atan2(b, a);
    const inner = AutoMovieGeometryMath.acos(Math.max(-1, Math.min(1, (hi - c) / r)));
    const outer = AutoMovieGeometryMath.acos(Math.max(-1, Math.min(1, (lo - c) / r)));
    if (inner === 0) add(phase - outer, phase + outer);
    else if (outer === Math.PI) add(phase + inner, phase + period - inner);
    else {
      add(phase - outer, phase - inner);
      add(phase + inner, phase + outer);
    }
    ++required;
  }
  // A room without any arc in it is a question of the coordinate alone.
  if (!required) return null;
  // Open before closing at equal angles so that tangencies count.
  edges.sort((a, b) => a.at - b.at || b.step - a.step);
  let count = 0;
  let from = 0;
  let best = Infinity;
  let tied = false;
  for (const { at, step } of edges) {
    if (step > 0) {
      if (++count === required) from = at;
      continue;
    }
    if (count-- !== required) continue;
    const turn = slack > 0 ? from + (at - from) / 2 : from > 0 ? from : at < 0 ? at : 0;
    // The two period lifts may round in opposite directions. A tie
    // within the angle arithmetic must keep the solver's branch choice.
    const gap = Math.abs(turn) - Math.abs(best);
    const rounding = 16 * Number.EPSILON * period;
    if (gap < -rounding) {
      best = turn;
      tied = false;
    } else if (gap <= rounding && turn * best < 0) tied = true;
  }
  return best === Infinity ? undefined : tied ? null : best;
}

/** Bring the bounds of a measure, widened by a part of its tolerance, to the number that swings. */
function boundWave(
  { least, most, tolerance, of }: IWave,
  slack: number,
): readonly [least: number, most: number] | null {
  const lo = least - slack * tolerance;
  const hi = most + slack * tolerance;
  if (of === undefined) return [lo, hi];
  if (hi < 0) return null;
  if (of === "square") {
    const lower = Math.max(0, lo);
    return [lower * lower, hi * hi];
  }
  if (lo > 180) return null;
  return [AutoMovieGeometryMath.cos(Math.min(180, hi) * Math.PI / 180), AutoMovieGeometryMath.cos(Math.max(0, lo) * Math.PI / 180)];
}

/** Bounds of one measure in its own unit. */
interface IBounds {
  readonly least: number;
  readonly most: number;
  readonly tolerance: number;

  /** What swings where it is not the measure itself. */
  readonly of?: "square" | "cosine";
}

/** A number c + a cos(t) + b sin(t) of the turn t, radians. */
interface IWave extends IBounds {
  readonly a: number;
  readonly b: number;
  readonly c: number;
}

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
