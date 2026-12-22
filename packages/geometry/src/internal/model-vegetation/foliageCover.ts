import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { facing } from "../rigid-transforms/transform/facing";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, cross, dot, length, scale, subtract } from "../vectors/vector3";

/** Traverse exposed faces in cumulative area order. Shared interfaces cancel and cuts carry no leaves. */
export function foliageCover(part: IModelPlacement, index: number, blade: number): {
  count: number; at: (i: number, u: number, v: number) => IAutoMovieTransform;
} {
  interface Face { loop: IAutoMovieVector3[]; normal: IAutoMovieVector3; covered: boolean }
  const faces: Face[] = [];
  const located: IPathTree<number, Face> = { next: new Map() };
  for (const form of part.forms) {
    const cell = form.cell;
    if (!cell) throw new RangeError("Cover needs convex cells");
    const point = preparePoint({ position: form.frame.translation, rotation: form.frame.rotation });
    for (const face of cell.hull.faces) {
      const normal = rotateVector(form.frame.rotation, face.normal);
      const loop = face.loop.map(point);
      if (Math.abs(dot(loop[0]!, normal)) <= cell.hull.tolerance) continue;
      const node = pathNode(located, [...loop].sort((a, b) => a.x - b.x || a.y - b.y || a.z - b.z)
        .flatMap((p) => [p.x, p.y, p.z]));
      const prior = node.value;
      if (!prior) faces.push(node.value = { loop, normal, covered: false });
      else if (!prior.covered && dot(prior.normal, normal) < 0) prior.covered = true;
      else throw new RangeError("Ambiguous foliage cover interface");
    }
  }
  const triangles: { end: number; a: IAutoMovieVector3; b: IAutoMovieVector3;
    c: IAutoMovieVector3; normal: IAutoMovieVector3 }[] = [];
  let area: number = 0;
  for (const { loop, normal, covered } of faces) if (!covered) {
    const a = loop[0]!;
    for (let k: number = 2; k < loop.length; ++k) {
      const b = subtract(loop[k - 1]!, a);
      const c = subtract(loop[k]!, a);
      area += length(cross(b, c)) / 2;
      triangles.push({ end: area, a, b, c, normal });
    }
  }
  const count = Math.ceil(area * index / blade);
  if (count <= 0 || !Number.isSafeInteger(count)) throw new RangeError("No measurable bearing area for foliage");
  let cursor: number = 0;
  return { count, at(i, u, v) {
    const address = (i + 0.5) / count * area;
    while (cursor + 1 < triangles.length && triangles[cursor]!.end < address) ++cursor;
    const { a, b, c, normal } = triangles[cursor]!;
    const radial = Math.sqrt(u);
    return facing(add(a, add(scale(b, radial * (1 - v)), scale(c, radial * v))), normal, b);
  } };
}
