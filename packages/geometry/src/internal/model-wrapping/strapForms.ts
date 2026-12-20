import type {
  IAutoMovieModelAnchor, IAutoMovieModelShapeStrap, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { betweenForm } from "../model-form/betweenForm";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { addScaled, dot, equals, subtract } from "../vectors/vector3";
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
  const cut: IWrapSection = wrapSection(shape, part, anchor);
  const { plane, ring, center, toward } = cut;
  const from: IWrapEnd = wrapEnd(cut, cut.project(anchor(shape.from).translation));
  const to: IWrapEnd = wrapEnd(cut, cut.project(anchor(shape.to).translation));
  if (equals(from.point, to.point)) throw new RangeError("Specify distinct strap anchors in the cut");
  // MuJoCo da8449a12f4c src/engine/engine_util_misc.c:85-179,
  // test/engine/engine_util_misc_test.cc:349-410. Use the winding of
  // start -> side -> end to distinguish a long arc from its complement.
  const a: IAutoMovieVector3 = subtract(from.point, center);
  const b: IAutoMovieVector3 = subtract(to.point, center);
  const angle: number = turn(a, toward) + turn(toward, b);
  const sign: number = angle > 0 ? 1 : -1;
  const path: IAutoMovieVector3[] = [from.point];
  const direct: IAutoMovieVector3 | null = Math.abs(angle - turn(a, b)) < Math.PI ? straightEnd() : null;
  if (direct) path.push(direct);
  else {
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
  const model: (p: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint({ position: plane.translation, rotation: plane.rotation });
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

  // Clip the closed segment against the half-planes. A single contact
  // or a run along one edge is straight and can anchor a free run.
  function straightEnd(): IAutoMovieVector3 | null {
    let low: number = 0;
    let high: number = 1;
    let along: boolean = false;
    for (let i: number = 0; i < ring.length; ++i) {
      const p: IAutoMovieVector3 = ring[i]!;
      const n: IAutoMovieVector3 = cut.normals[i]!;
      const left: number = dot(n, subtract(from.point, p));
      const right: number = dot(n, subtract(to.point, p));
      if (left > 0 && right > 0) {
        low = Infinity;
        break;
      }
      if (left === 0 && right === 0) along = true;
      if (left > 0) low = Math.max(low, left / (left - right));
      if (right > 0) high = Math.min(high, left / (left - right));
      if (low > high) break;
    }
    if (low < high && !along) return null;
    if (!shape.loose || !to.exterior) return to.point;
    if (low > high || !(high > 0))
      throw new RangeError("A free strap needs a last contact on the requested side");
    return addScaled(from.point, subtract(to.point, from.point), high);
  }
}
