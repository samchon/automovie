import type {
  IAutoMovieModelAnchor, IAutoMovieModelShapeStrap, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { betweenForm } from "../model-form/betweenForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { dot, subtract } from "../vectors/vector3";
import type { IWrapEnd } from "./IWrapEnd";
import type { IWrapSection } from "./IWrapSection";
import { externalRun } from "./externalRun";
import { sampleRun } from "./sampleRun";
import { wrapEnd } from "./wrapEnd";
import { wrapSection } from "./wrapSection";

export function strapForms(
  shape: IAutoMovieModelShapeStrap,
  part: (id: string) => IModelPlacement,
  anchor: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
): readonly IModelForm[] {
  if (!(shape.radius > 0 && (shape.gap ?? 0) >= 0))
    throw new RangeError("Specify a positive strap radius and a nonnegative gap");
  const plane: IAutoMovieTransform = anchor(shape.plane);
  const cut: IWrapSection = wrapSection(shape, part(shape.round), plane);
  const { ring, center, toward } = cut;
  const from: IWrapEnd = wrapEnd(ring, cut.project(anchor(shape.from).translation));
  const to: IWrapEnd = wrapEnd(ring, cut.project(anchor(shape.to).translation));
  // MuJoCo da8449a12f4c src/engine/engine_util_misc.c:85-179,
  // test/engine/engine_util_misc_test.cc:349-410. Use the winding of
  // start -> side -> end to distinguish a long arc from its complement.
  const a: IAutoMovieVector3 = subtract(from.point, center);
  const b: IAutoMovieVector3 = subtract(to.point, center);
  const angle: number = turn(a, toward) + turn(toward, b);
  const sign: number = angle > 0 ? 1 : -1;
  const path: IAutoMovieVector3[] = [from.point];
  const direct: boolean = Math.abs(angle - turn(a, b)) < Math.PI && clear();
  if (direct) {
    if (shape.loose && to.exterior)
      throw new RangeError("A free strap needs a last contact on the requested side");
    path.push(to.point);
  } else {
    // OpenSim 7e60ab548bd7 OpenSim/Simulation/Wrap/WrapEllipsoid.cpp:535-550,
    // tests/testGeometryPathWrapping.cpp:216-267. Join the two tangencies
    // within one plane. Here its boundary consists of straight hull edges.
    const start: number = sign > 0 ? from.entry : from.exit;
    let end: number = sign > 0 ? to.exit : to.entry;
    if (sign * (end - start) < 0) end += sign * ring.length;
    if (from.exterior) path.push(vertex(start));
    for (let i: number = sign > 0 ? Math.floor(start) + 1 : Math.ceil(start) - 1;
      sign * (end - i) > 0; i += sign)
      path.push(vertex(i));
    if (to.exterior && end !== start) path.push(vertex(end));
    if (!to.exterior || !shape.loose) path.push(to.point);
  }
  const points: IAutoMovieVector3[] = sampleRun(path, shape.segments);
  if (!direct) externalRun(points, path, ring, sign, !!shape.loose);
  const model = preparePoint({ position: plane.translation, rotation: plane.rotation });
  const forms: IModelForm[] = [];
  let p: IAutoMovieVector3 = model(points[0]!);
  for (let i: number = 1; i < points.length; ++i) {
    const q: IAutoMovieVector3 = model(points[i]!);
    forms.push(betweenForm(p, q, shape.radius, true));
    p = q;
  }
  return forms;

  function turn(p: IAutoMovieVector3, q: IAutoMovieVector3): number {
    return Math.atan2(p.x * q.z - p.z * q.x, dot(p, q));
  }

  function vertex(i: number): IAutoMovieVector3 {
    return ring[(i + ring.length) % ring.length]!;
  }

  // Intersect the parameter interval of the direct segment with the
  // open interior of every edge. Touching a supporting line is allowed.
  function clear(): boolean {
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < ring.length; ++i) {
      const p: IAutoMovieVector3 = ring[i]!;
      const d: IAutoMovieVector3 = subtract(vertex(i + 1), p);
      const n: IAutoMovieVector3 = { x: d.z, y: 0, z: -d.x };
      const left: number = dot(n, subtract(from.point, p));
      const right: number = dot(n, subtract(to.point, p));
      if (left >= 0 && right >= 0) return true;
      if (left >= 0) low = Math.max(low, left / (left - right));
      if (right >= 0) high = Math.min(high, left / (left - right));
      if (low >= high) return true;
    }
    return false;
  }
}
