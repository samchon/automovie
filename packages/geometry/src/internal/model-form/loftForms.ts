import type {
  IAutoMovieModelPoint, IAutoMovieModelShapeLoft, IAutoMovieProfilePoint, IAutoMovieVector3,
} from "@automovie/interface";

import { add, cross, dot, length, scale, subtract } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { convexForm } from "./convexForm";
import { radialDirections } from "./radialDirections";

export function loftForms(shape: IAutoMovieModelShapeLoft): IModelForm[] {
  const outer: IAutoMovieVector3[][] = shape.outer.map(section);
  const inner: IAutoMovieVector3[][] | undefined = shape.inner?.map(section);
  if (outer.length < 2 || (inner && inner.length !== outer.length))
    throw new RangeError("A loft needs at least two matching sections");
  const count: number = outer[0]!.length;
  if (count < (inner ? 2 : 3) || [...outer, ...(inner ?? [])].some(
    (row: IAutoMovieVector3[]): boolean => row.length !== count))
    throw new RangeError("Loft section sizes differ");
  const forms: IModelForm[] = [];
  const rows = inner ? [] : outer.map((points) => {
    const p = points[0]!;
    const delta = points.reduce((sum, q) => add(sum, subtract(q, p)), { x: 0, y: 0, z: 0 });
    return { centre: add(p, scale(delta, 1 / points.length)), points };
  });
  for (let row: number = 1; row < outer.length; ++row) {
    if (!inner) {
      forms.push({ ...convexForm([...outer[row - 1]!, ...outer[row]!]),
        sections: [rows[row - 1]!, rows[row]!] });
      continue;
    }
    for (let i: number = 0; i < count - (shape.closed ? 0 : 1); ++i) {
      const j: number = (i + 1) % count;
      const points: IAutoMovieVector3[] = [];
      for (const k of [row - 1, row]) points.push(outer[k]![i]!, outer[k]![j]!, inner[k]![j]!, inner[k]![i]!);
      const form: IModelForm = convexForm(points);
      // Certify all six intended quads against actual supporting planes.
      // A twisted patch cannot be replaced by its convex envelope.
      const hull = form.cell!.hull;
      for (const face of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5],
        [2, 3, 7, 6], [3, 0, 4, 7]]) {
        const a: IAutoMovieVector3 = points[face[0]!]!;
        const normal: IAutoMovieVector3 = cross(subtract(points[face[1]!]!, a), subtract(points[face[2]!]!, a));
        const tolerance: number = length(normal) * hull.tolerance;
        const distances: number[] = points.map((p: IAutoMovieVector3): number => dot(normal, subtract(p, a)));
        if (!length(normal) || Math.abs(distances[face[3]!]!) > tolerance ||
          (Math.min(...distances) < -tolerance && Math.max(...distances) > tolerance))
          throw new RangeError(`Unverified wall interface at section ${row}, corner ${i}`);
      }
      forms.push(form);
    }
  }
  return forms;

  function section(input: IAutoMovieModelShapeLoft.Section): IAutoMovieVector3[] {
    if (!("radius" in input))
      return input.map((p: IAutoMovieModelPoint): IAutoMovieVector3 => {
        if ("part" in p) throw new RangeError("Resolve each loft anchor before construction");
        return p;
      });
    const { radius, segments, arc = { from: 0, to: 360 } } = input;
    const directions: IAutoMovieProfilePoint[] = radialDirections(segments, arc);
    return directions.map((d: IAutoMovieProfilePoint, i: number): IAutoMovieVector3 => {
      const angle: number = arc.from + (arc.to - arc.from) * i / segments;
      const override: number | undefined = input.at?.find((item) => (item.angle - angle) % 360 === 0)?.radius;
      const x: number = override ?? (typeof radius === "number" ? radius : radius.x);
      const z: number = override ?? (typeof radius === "number" ? radius : radius.z);
      if (!(x > 0 && z > 0)) throw new RangeError("A regular section requires positive radii");
      return { x: d.x * x, y: input.y, z: d.y * z };
    });
  }
}
