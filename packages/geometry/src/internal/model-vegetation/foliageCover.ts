import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { exposedFaces } from "../model-form/exposedFaces";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { facing } from "../rigid-transforms/transform/facing";
import { add, cross, dot, length, scale, subtract } from "../vectors/vector3";

/** Traverse exposed faces in cumulative area order. Shared interfaces cancel and cuts carry no copies. */
export function foliageCover(
  part: IModelPlacement,
  index: number,
  blade: number,
  tell?: (reason: string) => void,
): {
  count: number; at: (i: number, u: number, v: number) => IAutoMovieTransform;
} {
  const triangles: { end: number; a: IAutoMovieVector3; b: IAutoMovieVector3;
    c: IAutoMovieVector3; normal: IAutoMovieVector3
  }[] = [];
  let area: number = 0;
  for (const { loop, normal } of exposedFaces(
    part.forms,
    (corner, out, tolerance) => Math.abs(dot(corner, out)) <= tolerance,
    tell,
  )) {
    const a = loop[0]!;
    for (let k: number = 2; k < loop.length; ++k) {
      const b = subtract(loop[k - 1]!, a);
      const c = subtract(loop[k]!, a);
      area += length(cross(b, c)) / 2;
      triangles.push({ end: area, a, b, c, normal });
    }
  }
  const count = Math.ceil(area * index / blade);
  if (count <= 0 || !Number.isSafeInteger(count))
    throw new RangeError("No measurable area bears the copies");
  let cursor: number = 0;
  return {
    count,
    at(i, u, v) {
      const address = (i + 0.5) / count * area;
      while (cursor + 1 < triangles.length && triangles[cursor]!.end < address)
        ++cursor;
      const { a, b, c, normal } = triangles[cursor]!;
      const radial = Math.sqrt(u);
      return facing(
        add(a, add(scale(b, radial * (1 - v)), scale(c, radial * v))),
        normal,
        b,
      );
    },
  };
}
