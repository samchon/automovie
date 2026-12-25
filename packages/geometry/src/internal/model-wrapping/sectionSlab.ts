import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IModelForm } from "../model-form/IModelForm";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { addScaled, subtract } from "../vectors/vector3";

/**
 * The corners of a form between two planes at `half` on either side of the plane of `frame`: its own
 * and those where its edges pass the two planes.
 *
 * @reference [trimesh](https://github.com/mikedh/trimesh): a mesh cut by a plane
 */
export function sectionSlab(
  form: IModelForm,
  frame: IAutoMovieTransform,
  half: number,
): IAutoMovieVector3[] {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePoint({ position: frame.translation, rotation: frame.rotation });
  const out: IAutoMovieVector3[] = [];
  const hull = form.solid?.kind === "hull" ? form.solid.hull : undefined;
  if (hull?.edges) {
    const placed: Map<IAutoMovieVector3, IAutoMovieVector3> = new Map(
      hull.vertices.map((vertex) => [vertex, place(vertex)]),
    );
    for (const point of placed.values()) keep(point);
    for (const [a, b] of hull.edges)
      cut(placed.get(a) ?? place(a), placed.get(b) ?? place(b));
    return out;
  }
  const { mesh } = realizeGeometry(form.geometry);
  const { positions } = mesh;
  const indices: ArrayLike<number> = triangleIndicesOf(mesh, "wrapped part");
  const points: IAutoMovieVector3[] = Array.from(
    { length: Math.floor(positions.length / 3) },
    (_, i) =>
      place({
        x: positions[3 * i]!,
        y: positions[3 * i + 1]!,
        z: positions[3 * i + 2]!,
      }),
  );
  for (const point of points) keep(point);
  for (let i: number = 0; i + 2 < indices.length; i += 3) {
    const [a, b, c] = [
      points[indices[i]!]!,
      points[indices[i + 1]!]!,
      points[indices[i + 2]!]!,
    ];
    cut(a, b);
    cut(b, c);
    cut(c, a);
  }
  return out;

  function keep(point: IAutoMovieVector3): void {
    if (Math.abs(point.y) <= half) out.push(point);
  }

  function cut(a: IAutoMovieVector3, b: IAutoMovieVector3): void {
    for (const y of [-half, half])
      if ((a.y < y && y < b.y) || (b.y < y && y < a.y))
        out.push(addScaled(a, subtract(b, a), (y - a.y) / (b.y - a.y)));
  }
}
