import type {
  IAutoMovieModelShapeLoft,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add, scale, subtract } from "../vectors/vector3";
import type { IModelForm } from "./IModelForm";
import { convexCell } from "./convexCell";
import { loftCorners } from "./loftCorners";
import { loftSection } from "./loftSection";
import { openLoftForms } from "./openLoftForms";
import { orderLoft } from "./orderLoft";
import { refineLoftRows } from "./refineLoftRows";
import { splitLoftFloor } from "./splitLoftFloor";
import { wallPatchForms } from "./wallPatchForms";

/** The convex cells between the sections of a loft. A stretch without a volume is left out and told. */
export function loftForms(
  source: IAutoMovieModelShapeLoft, tell: (field: string, reason: string) => void,
  moments: boolean = true,
): IModelForm[] {
  const shape = orderLoft(source);
  const own: readonly IAutoMovieModelShapeLoft.Section[] = [
    ...shape.outer,
    ...(shape.inner ?? []),
  ];
  let ownCorners: number | undefined;
  const resolveOwnCorners = (): number => (ownCorners ??= loftCorners(own));
  let outer: IAutoMovieVector3[][] = shape.outer.map((row) =>
    loftSection(row, own, resolveOwnCorners),
  );
  let inner: IAutoMovieVector3[][] | undefined = shape.inner?.map((row) =>
    loftSection(row, own, resolveOwnCorners),
  );
  let holes: readonly IAutoMovieVector3[][][] = (shape.holes ?? [])
    .map((hole) => {
      let holeCorners: number | undefined;
      const resolveHoleCorners = (): number => (holeCorners ??= loftCorners(hole));
      return hole.map((row) => loftSection(row, hole, resolveHoleCorners));
    });
  if (
    outer.length < 2 ||
    [...(inner ? [inner] : []), ...holes].some((rows) => rows.length !== outer.length)
  )
    throw new RangeError("A loft needs at least two matching sections");
  if (inner && holes.length)
    throw new RangeError("A loft has either an inner wall or holes");
  const count: number = outer[0]!.length;
  if (count < (inner ? 2 : 3) || [...outer, ...(inner ?? [])].some(
    (row: IAutoMovieVector3[]): boolean => row.length !== count))
    throw new RangeError("Loft section sizes differ");
  if (holes.some((rows) => rows.some((row) => row.length !== rows[0]!.length)))
    throw new RangeError("The sections of a hole in a loft differ in size");
  if (shape.curves?.length) {
    const surfaces = refineLoftRows(shape.curves, inner ? [outer, inner] : [outer, ...holes]);
    outer = surfaces[0]!;
    if (inner) inner = surfaces[1]!;
    else holes = surfaces.slice(1);
  }
  const forms: IModelForm[] = [];
  if (shape.floorThickness !== undefined) {
    if (!inner || !shape.closed || count < 3) {
      tell("floorThickness", "A floor needs a closed hollow wall.");
      return forms;
    }
    let floor: IAutoMovieVector3[][];
    try {
      floor = splitLoftFloor(outer, inner, shape.floorThickness);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      tell("floorThickness", error.message);
      return forms;
    }
    // Fill only the cavity below the cut. Both copies of the interface
    // share their vertices, including every intermediate curved row.
    const plug = loftForms({ type: "loft", outer: floor }, (_, reason) => tell("floorThickness", reason), moments);
    for (const cell of plug) forms.push(cell);
  }
  const open: IModelForm[] | null = inner
    ? null
    : openLoftForms(outer, holes, tell, moments);
  if (open) return open;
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
      ], moments);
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
        ...wallPatchForms(points, `section ${row}, corner ${i}`, (reason) => tell("outer", reason), moments),
      );
    }
  }
  return forms;
}
