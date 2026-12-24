import type {
  IAutoMovieModelPoint,
  IAutoMovieModelShapeLoft,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add, scale, subtract } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { loftCorners } from "./loftCorners";
import { openLoftForms } from "./openLoftForms";
import { radialDirections } from "./radialDirections";
import { wallPatchForms } from "./wallPatchForms";

/** The convex cells between the sections of a loft. A stretch without a volume is left out and told. */
export function loftForms(
  shape: IAutoMovieModelShapeLoft, tell: (field: string, reason: string) => void,
): IModelForm[] {
  const own: readonly IAutoMovieModelShapeLoft.Section[] = [...shape.outer, ...(shape.inner ?? [])];
  const outer: IAutoMovieVector3[][] = shape.outer.map((row) => section(row, own));
  const inner: IAutoMovieVector3[][] | undefined = shape.inner?.map((row) => section(row, own));
  const holes: readonly IAutoMovieVector3[][][] = (shape.holes ?? [])
    .map((hole) => hole.map((row) => section(row, hole)));
  if (outer.length < 2 || [...(inner ? [inner] : []), ...holes].some((rows) => rows.length !== outer.length))
    throw new RangeError("A loft needs at least two matching sections");
  if (inner && holes.length)
    throw new RangeError("A loft has either an inner wall or holes");
  const count: number = outer[0]!.length;
  if (count < (inner ? 2 : 3) || [...outer, ...(inner ?? [])].some(
    (row: IAutoMovieVector3[]): boolean => row.length !== count))
    throw new RangeError("Loft section sizes differ");
  if (holes.some((rows) => rows.some((row) => row.length !== rows[0]!.length)))
    throw new RangeError("The sections of a hole in a loft differ in size");
  const open: IModelForm[] | null = inner ? null : openLoftForms(outer, holes, tell);
  if (open) return open;
  const forms: IModelForm[] = [];
  const rows = inner
    ? []
    : outer.map((points) => {
        const p = points[0]!;
        const delta = points.reduce((sum, q) => add(sum, subtract(q, p)), {
          x: 0,
          y: 0,
          z: 0,
        });
        return { centre: add(p, scale(delta, 1 / points.length)), points };
      });
  for (let row: number = 1; row < outer.length; ++row) {
    if (!inner) {
      const cell: IModelForm | null = convexCell([
        ...outer[row - 1]!,
        ...outer[row]!,
      ]);
      if (cell === null)
        tell("outer", `The loft has no volume between sections ${row - 1} and ${row}`);
      else forms.push({ ...cell, sections: [rows[row - 1]!, rows[row]!] });
      continue;
    }
    for (let i: number = 0; i < count - (shape.closed ? 0 : 1); ++i) {
      const j: number = (i + 1) % count;
      const points: IAutoMovieVector3[] = [];
      for (const k of [row - 1, row])
        points.push(outer[k]![i]!, outer[k]![j]!, inner[k]![j]!, inner[k]![i]!);
      forms.push(
        ...wallPatchForms(points, `section ${row}, corner ${i}`, (reason) => tell("outer", reason)),
      );
    }
  }
  return forms;

  /** The corners of a section, as many as the others it goes with take. */
  function section(
    input: IAutoMovieModelShapeLoft.Section,
    others: readonly IAutoMovieModelShapeLoft.Section[],
  ): IAutoMovieVector3[] {
    if (!("radius" in input))
      return input.map((p: IAutoMovieModelPoint): IAutoMovieVector3 => {
        if ("part" in p)
          throw new RangeError("Resolve each loft anchor before construction");
        return p;
      });
    const { radius, arc = { from: 0, to: 360 } } = input;
    // An open arc has one corner more than it has sides.
    const segments: number = input.segments ??
      loftCorners(others) - Number(arc.to - arc.from !== 360);
    const directions: IAutoMovieVector2[] = radialDirections(segments, arc);
    return directions.map((
      d: IAutoMovieVector2,
      i: number,
    ): IAutoMovieVector3 => {
      const angle: number = arc.from + (arc.to - arc.from) * i / segments;
      const override: number | undefined = input.at?.find((item) => (item.angle - angle) % 360 === 0)?.radius;
      const x: number = override ?? (typeof radius === "number" ? radius : radius.x);
      const z: number = override ?? (typeof radius === "number" ? radius : radius.z);
      if (x <= 0 || z <= 0)
        throw new RangeError("A regular section requires positive radii");
      return { x: d.x * x, y: input.y, z: d.y * z };
    });
  }
}
