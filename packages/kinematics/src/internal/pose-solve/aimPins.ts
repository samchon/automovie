import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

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
  // Ranks only compete when the final pose cannot meet every pin.
  if (statements.length < 3) return null;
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
  const longest = (axis?: IAutoMovieVector3) => {
    let size: number = 0;
    let best: { readonly ask: NonNullable<ReturnType<typeof pin>>; readonly vector: IAutoMovieVector3 } | undefined;
    for (let i: number = 1; i < statements.length; ++i) {
      const index: number = statements[i]!;
      // The baseline pass checked all six directions of each pin.
      const ask = axis ? ground.asks.get(index)![0] : pin(index);
      if (ask?.type !== "hold" || ask.b.type !== "fixed") return null;
      const edge = AutoMovieGeometryVector3.subtract(ask.b.transform.position, base);
      const vector = axis ? AutoMovieGeometryVector3.cross(axis, edge) : edge;
      const length = AutoMovieGeometryVector3.length(vector);
      if (length > size) {
        size = length;
        best = { ask, vector };
      }
    }
    // The squares under a length can pass the range of a number.
    if (!best || size <= origin.tolerance.distance || size === Infinity) return null;
    return { size, unit: AutoMovieGeometryVector3.scale(best.vector, 1 / size), ask: best.ask };
  };
  const line = longest();
  if (!line) return null;
  const face = longest(line.unit);
  if (!face || face.size <= Math.sqrt(Number.EPSILON) * line.size) return null;
  const target = holdTarget(start.scene, origin, "b");
  if (!target) return null;
  const end = holdTarget(start.scene, line.ask, "b");
  if (!end) return null;
  const edge = AutoMovieGeometryVector3.subtract(end.position, target.position);
  const length = AutoMovieGeometryVector3.length(edge);
  if (Math.abs(length - line.size) > origin.tolerance.distance || length === 0) return null;
  const axis = AutoMovieGeometryVector3.scale(edge, 1 / length);
  const cosine: number = AutoMovieGeometryVector3.dot(line.unit, axis);
  const third = holdTarget(start.scene, face.ask, "b");
  if (!third) return null;
  const normal = AutoMovieGeometryVector3.cross(axis, AutoMovieGeometryVector3.subtract(third.position, target.position));
  const height = AutoMovieGeometryVector3.length(normal);
  if (Math.abs(height - face.size) > origin.tolerance.distance || height === 0) return null;
  // Near a half turn, 1 + cosine loses the small angle to cancellation.
  // A half turn about the triangle normal reverses only the baseline.
  const flip: boolean = 1 + cosine <= Math.sqrt(Number.EPSILON);
  const cross = flip ? AutoMovieGeometryVector3.cross(axis, line.unit) : AutoMovieGeometryVector3.cross(line.unit, axis);
  const swing = AutoMovieGeometryQuaternion.normalize({ ...cross, w: flip ? 1 - cosine : 1 + cosine });
  const align = flip ? AutoMovieGeometryQuaternion.multiply(swing, { ...face.unit, w: 0 }) : swing;
  const from = AutoMovieGeometryQuaternion.rotateVector(align, face.unit);
  const roll = AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.dot(axis, AutoMovieGeometryVector3.cross(from, normal)), AutoMovieGeometryVector3.dot(from, normal));
  const rotation = AutoMovieGeometryQuaternion.multiply(AutoMovieGeometryQuaternion.fromAxisAngleVector(AutoMovieGeometryVector3.scale(axis, roll)), align);
  const position = AutoMovieGeometryVector3.subtract(target.position, AutoMovieGeometryQuaternion.rotateVector(rotation, base));
  const pose = { bodies: start.pose.bodies.map((one) => one.body === body
    ? { ...one, root: { position, rotation } }
    : one) };
  const state = readState(problem, pose, undefined, true);
  return !state.findings.length && state.misses.every(({ most }) => most <= SETTLED) ? state : null;
}
