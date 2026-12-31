import type {
  IAutoMovieModelShapePath,
  IAutoMovieModelShapeStrut,
  IAutoMovieVector3,
} from "@automovie/interface";

import { resolvedEnd } from "../model-form/resolvedEnd";
import { projectPartLeafOrigin } from "../part-model/projectPartLeafOrigin";
import { inverse, rotateVector } from "../rotation/quaternion";
import { add, length, subtract } from "../vectors/vector3";
import type { IModelPlacement } from "./IModelPlacement";
import type { ModelIssues } from "./ModelIssues";

type Span = IAutoMovieModelShapePath | IAutoMovieModelShapeStrut;

/** The sibling frame and its physical cells, including nested placements. */
interface ISurfaceTarget {
  readonly frame: IModelPlacement["frame"];
  readonly forms: Parameters<typeof projectPartLeafOrigin>[2];
}

/** Read both entry rays from the original course, in the span's own frame. */
export function terminateSpan<T extends Span>(
  shape: T,
  lookup: (name: string) => ISurfaceTarget,
  report?: { issues: ModelIssues; path: readonly (string | number)[] },
): Extract<Span, { type: T["type"] }>;
export function terminateSpan(
  shape: Span,
  lookup: (name: string) => ISurfaceTarget,
  report?: { issues: ModelIssues; path: readonly (string | number)[] },
): Span {
  const ends = shape.surfaceEnds;
  if (!ends) return shape;
  if (shape.type === "path" && (shape.closed || shape.helix))
    throw new RangeError("A surface stop requires an open path with point ends.");
  if (shape.type === "strut" && (shape.length || shape.rim || shape.clear || shape.wall?.overlap))
    throw new RangeError("A surface stop cannot also move or trim the span.");
  const course = shape.type === "strut" ? [shape.from, shape.to] : shape.points;
  if (course.length < 2) throw new RangeError("A surface stop needs a span.");
  const last: number = course.length - 1;
  const from = stop("from", 0, 1);
  const to = stop("to", last, last - 1);
  if (report && ((ends.from !== undefined && !from) || (ends.to !== undefined && !to)))
    throw report.issues;
  if (last === 1 && from && to) {
    // Compare along the largest component. A dot product of two short
    // spans can round to zero even when the ends are distinct.
    const delta = subtract(point(1), point(0));
    const key = Math.abs(delta.x) >= Math.abs(delta.y) && Math.abs(delta.x) >= Math.abs(delta.z)
      ? "x" : Math.abs(delta.y) >= Math.abs(delta.z) ? "y" : "z";
    if (delta[key] > 0 ? to[key] <= from[key] : to[key] >= from[key])
      throw new RangeError("The two surfaces leave no positive span.");
  }
  const { surfaceEnds: _ends, ...resolved } = shape;
  if (resolved.type === "strut")
    return {
      ...resolved,
      from: from ? { part: null, offset: from } : resolved.from,
      to: to ? { part: null, offset: to } : resolved.to,
    };
  const points = resolved.points.slice();
  if (from) points[0] = from;
  if (to) points[last] = to;
  return { ...resolved, points };

  function point(index: number): IAutoMovieVector3 {
    const p = course[index]!;
    if ("center" in p || "bow" in p)
      throw new RangeError("A surface ray needs two adjacent point stations.");
    return "part" in p ? resolvedEnd(p) : p;
  }

  function stop(side: "from" | "to", end: number, adjacent: number): IAutoMovieVector3 | undefined {
    const name = ends?.[side];
    if (name === undefined) return undefined;
    const read = (): IAutoMovieVector3 => {
      const { frame, forms } = lookup(name);
      const local = inverse(frame.rotation);
      const start = point(adjacent);
      const delta = subtract(point(end), start);
      const offset = subtract(start, frame.translation);
      // The differences of points in opposite directions may overflow.
      if (length(delta) === Infinity || length(offset) === Infinity)
        throw new RangeError("The endpoint ray is outside the coordinate range.");
      const ray = rotateVector(local, delta);
      const hit = projectPartLeafOrigin(
        { type: "enter", toward: [ray.x, ray.y, ray.z] }, rotateVector(local, offset), forms,
      );
      const result = add(frame.translation, rotateVector(frame.rotation, hit.origin));
      // A large translation can put the world hit outside binary64.
      if (length(result) === Infinity)
        throw new RangeError("The endpoint is outside the coordinate range.");
      return result;
    };
    return report
      ? report.issues.attempt("model.assembly", [...report.path, "surfaceEnds", side], read)
      : read();
  }
}
