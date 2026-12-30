import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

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
 * c + a cos(t) + b sin(t). Only the closest allowed lift on either side
 * of the base matters. Ambiguous departures stay with the ranked search.
 */
export function aimTurn(
  problem: IPoseProblem,
  start: IPoseState,
  body: number,
  first: number,
  last: number,
  direction: Vector,
): IPoseState | null {
  if (problem.bends.length || problem.speeds.length || problem.posture ||
    problem.freedoms[0]!.comfort || start.ease.offsets[0] !== 0 ||
    problem.ranks.filter(({ phase }) => phase === 1).length !== 1) return null;
  const swept = start.scene.placing.links[body];
  if (!swept) return null;
  const pivot = frameOfLink(swept.frames, first);
  const axis = Q.rotateVector(pivot.rotation, direction);
  const period = 2 * Math.PI;
  const least = Math.max(-period, start.box.least[0]!);
  const most = Math.min(period, start.box.most[0]!);
  if (!(least <= 0 && most >= 0)) return null;
  const edges: { at: number; step: number }[] = [];
  let required = 0;
  const add = (lo: number, hi: number): void => {
    const shift = period * Math.ceil((least - hi) / period);
    // At most three occurrences touch the two revolutions about zero.
    for (let i = 0; i < 3; ++i) {
      const start = Math.max(least, lo + shift + i * period);
      const end = Math.min(most, hi + shift + i * period);
      if (start <= end) edges.push({ at: start, step: 1 }, { at: end, step: -1 });
    }
  };
  const restrict = (a: number, b: number, c: number, lo: number, hi: number): boolean => {
    const r = Math.sqrt(a * a + b * b);
    if (r === 0) return lo <= c && c <= hi;
    if (!(r < Infinity && lo <= hi && lo <= c + r && hi >= c - r)) return false;
    if (lo <= c - r && hi >= c + r) return true;
    const phase = M.atan2(b, a);
    const inner = M.acos(Math.max(-1, Math.min(1, (hi - c) / r)));
    const outer = M.acos(Math.max(-1, Math.min(1, (lo - c) / r)));
    if (inner === 0) add(phase - outer, phase + outer);
    else if (outer === Math.PI) add(phase + inner, phase + period - inner);
    else {
      add(phase - outer, phase - inner);
      add(phase + inner, phase + outer);
    }
    ++required;
    return true;
  };
  for (const statement of problem.statements) {
    const asks = problem.ground.asks.get(statement)!;
    const ask = asks[0];
    if (asks.length !== 1 || !ask || (ask.type !== "hold" && ask.type !== "measure")) return null;
    const reader = ask.type === "hold" ? ask : ask.reader;
    if (reader.type === "coordinate") return null;
    const from = reader.type === "hold" ? reader.a : reader.from;
    const to = reader.type === "hold" ? reader.b : reader.to;
    if (from.type !== "fixed" || (from.body === body && from.link >= first && from.link <= last) ||
      to.type !== "fixed" || to.body !== body || to.link < first || to.link > last) return null;
    const fixed = placeFrame(start.scene.placing, from);
    const moving = placeFrame(start.scene.placing, to);
    if (!fixed.success || !moving.success) return null;
    const a = fixed.value.at;
    const b = moving.value.at;
    const arm = reader.type === "angle" ? Q.rotateVector(b.rotation, reader.axisB) : V.subtract(b.position, pivot.position);
    const axial = V.scale(axis, V.dot(arm, axis));
    const normal = V.subtract(arm, axial);
    const tangent = V.cross(axis, arm);
    const centre = reader.type === "angle" ? axial : V.add(V.subtract(pivot.position, a.position), axial);
    const along = (v: Vector, lo: number, hi: number) => {
      const line = Q.rotateVector(a.rotation, v);
      return restrict(V.dot(normal, line), V.dot(tangent, line), V.dot(centre, line), lo, hi);
    };
    if (ask.type === "hold") {
      if (ask.surfaces || ask.directions.slice(3).some((one) => one !== null)) return null;
      for (let i = 0; i < 3; ++i) {
        const range = ask.directions[i];
        if (!range) continue;
        if (range.type !== "range" || !along(AXES[i]!, range.least, range.most)) return null;
      }
    } else {
      const { least: lo, most: hi } = ask.asked;
      if (reader.type === "angle") {
        if (reader.about || lo > 180 || hi < 0 ||
          !along(reader.axisA, M.cos(Math.min(180, hi) * Math.PI / 180), M.cos(Math.max(0, lo) * Math.PI / 180))) return null;
      } else if (reader.type === "distance" && reader.along) {
        if (!along(reader.along, lo, hi)) return null;
      } else {
        const lower = Math.max(0, lo);
        if (hi < 0 || !restrict(2 * V.dot(centre, normal), 2 * V.dot(centre, tangent),
          V.dot(centre, centre) + V.dot(normal, normal), lower * lower, hi * hi)) return null;
      }
    }
  }
  if (!required) return null;
  // Open before closing at equal angles so that tangencies count.
  edges.sort((a, b) => a.at - b.at || b.step - a.step);
  let count = 0;
  let best = Infinity;
  let tied = false;
  for (const { at, step } of edges) {
    if (step > 0) ++count;
    if (count === required) {
      // The two period lifts may round in opposite directions. A tie
      // within the angle arithmetic must keep the solver's branch choice.
      const gap = Math.abs(at) - Math.abs(best);
      const rounding = 16 * Number.EPSILON * period;
      if (gap < -rounding) {
        best = at;
        tied = false;
      } else if (gap <= rounding && at * best < 0) tied = true;
    }
    if (step < 0) --count;
  }
  if (tied || best === Infinity || best === 0) return null;
  const state = readState(problem, movePose(problem, start.pose, Float64Array.of(best)), undefined, true);
  return !state.findings.length && state.misses.every(({ most }) => most <= SETTLED) ? state : null;
}

const AXES: readonly Vector[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];
