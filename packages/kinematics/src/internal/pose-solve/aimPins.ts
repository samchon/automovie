import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { SETTLED } from "./SETTLED";
import { holdTarget } from "./holdTarget";
import { readState } from "./readState";

/**
 * Three noncollinear point correspondences fix the pose of a free root.
 * Align a long baseline first, then the normal of the widest triangle
 * on that baseline. A reflection cannot pass the final check of all pins.
 */
export function aimPins(problem: IPoseProblem, start: IPoseState, body: number): IPoseState | null {
  const { ground, statements } = problem;
  if (statements.length < 3 || problem.ranks.filter(({ phase }) => phase === 1).length !== 1) return null;
  const pin = (index: number) => {
    const asks = ground.asks.get(index)!;
    const ask = asks[0];
    if (asks.length !== 1 || ask?.type !== "hold" || ask.surfaces ||
      ask.b.type !== "fixed" || ask.b.body !== body || ask.b.link !== 0 ||
      ask.a.type !== "fixed" || ask.a.body === body ||
      !ask.directions.every((axis, i) => i < 3
        ? axis?.type === "range" && axis.least === axis.most
        : axis === null)) return null;
    return ask;
  };
  const origin = pin(statements[0]!);
  if (!origin || origin.b.type !== "fixed") return null;
  const base = origin.b.transform.position;
  // Reject a degenerate triangle before placing any world target.
  const longest = (axis?: Vector) => {
    let size: number = 0;
    let best: { readonly ask: NonNullable<ReturnType<typeof pin>>; readonly vector: Vector } | undefined;
    for (let i: number = 1; i < statements.length; ++i) {
      const index: number = statements[i]!;
      // The baseline pass checked all six directions of each pin.
      const ask = axis ? ground.asks.get(index)![0] : pin(index);
      if (ask?.type !== "hold" || ask.b.type !== "fixed") return null;
      const edge = V.subtract(ask.b.transform.position, base);
      const vector = axis ? V.cross(axis, edge) : edge;
      const length = V.length(vector);
      if (length > size) {
        size = length;
        best = { ask, vector };
      }
    }
    if (!best || !(size > origin.tolerance.distance && size < Infinity)) return null;
    return { size, unit: V.scale(best.vector, 1 / size), ask: best.ask };
  };
  const line = longest();
  if (!line) return null;
  const face = longest(line.unit);
  if (!face || face.size <= Math.sqrt(Number.EPSILON) * line.size) return null;
  const target = holdTarget(start.scene, origin, "b");
  if (!target) return null;
  const end = holdTarget(start.scene, line.ask, "b");
  if (!end) return null;
  const edge = V.subtract(end.position, target.position);
  const length = V.length(edge);
  if (!(Math.abs(length - line.size) <= origin.tolerance.distance && length > 0)) return null;
  const axis = V.scale(edge, 1 / length);
  const cosine: number = V.dot(line.unit, axis);
  const third = holdTarget(start.scene, face.ask, "b");
  if (!third) return null;
  const normal = V.cross(axis, V.subtract(third.position, target.position));
  const height = V.length(normal);
  if (!(Math.abs(height - face.size) <= origin.tolerance.distance && height > 0)) return null;
  // Near a half turn, 1 + cosine loses the small angle to cancellation.
  // A half turn about the triangle normal reverses only the baseline.
  const flip: boolean = 1 + cosine <= Math.sqrt(Number.EPSILON);
  const cross = flip ? V.cross(axis, line.unit) : V.cross(line.unit, axis);
  const swing = Q.normalize({ ...cross, w: flip ? 1 - cosine : 1 + cosine });
  const align = flip ? Q.multiply(swing, { ...face.unit, w: 0 }) : swing;
  const from = Q.rotateVector(align, face.unit);
  const roll = M.atan2(V.dot(axis, V.cross(from, normal)), V.dot(from, normal));
  const rotation = Q.multiply(Q.fromAxisAngleVector(V.scale(axis, roll)), align);
  const position = V.subtract(target.position, Q.rotateVector(rotation, base));
  const pose = { bodies: start.pose.bodies.map((one) => one.body === body
    ? { ...one, root: { position, rotation } }
    : one) };
  const state = readState(problem, pose, undefined, true);
  return !state.findings.length && state.misses.every(({ most }) => most <= SETTLED) ? state : null;
}
