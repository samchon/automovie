import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import type { IHumanSurfaceNet } from "../IHumanSurfaceNet";

type Point = AutoMovieVector3Tuple;

interface IGuard {
  readonly a: number;
  readonly b: number;
  readonly axis: Point;
}

interface IStation {
  readonly name: string;
  readonly index: number;
  readonly rows: number[];
  readonly guards: IGuard[];
  unresolved: boolean;
}

/**
 * Couple the two displacements at a material station before accepting
 * either. A common translation cancels. Positive signed gaps at both
 * ends on the same axis keep the entire linear interval open. A shared
 * corner has zero gap by construction and needs no displacement limit.
 */
export function prepareHumanRimGaps(
  rims: IHumanSurfaceNet["rims"],
  position: (v: number) => Point,
  notes: IAutoMovieConstructionDiagnostic[],
): (refuse: (v: number, point: Point) => void) => void {
  const original: Map<number, Point> = new Map();
  const stations: IStation[] = [];
  const record = (name: string, paths: readonly Int32Array[]): void => {
    const count: number = paths[0]!.length;
    const start: number = stations.length;
    for (let i = 0; i < count; ++i) {
      const rows: number[] = paths.map((path) => path[i]!);
      for (const v of rows) if (!original.has(v)) original.set(v, position(v));
      stations.push({ name, index: i, rows, guards: [], unresolved: false });
    }
    const protect = (left: Int32Array, right: Int32Array): void => {
      const gaps: (Point | null)[] = Array.from(left, (a, i) =>
        AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(original.get(a)!, original.get(right[i]!)!)));
      for (let i = 1; i < count; ++i) {
        const a: Point | null = gaps[i - 1] ?? null, b: Point | null = gaps[i] ?? null;
        const axis: Point | null = a && b ? AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(a, b)) : a ?? b;
        for (let k = i - 1; k <= i; ++k) {
          if (left[k] === right[k]) continue;
          const gap: Point | null = gaps[k] ?? null;
          if (!gap || !axis || AutoMovieGeometrySolidVector.dot(axis, gap) <= 0) {
            stations[start + k]!.unresolved = true;
            notes.push({
              node: name, contract: "the drawing separates opposing folds",
              detail: `No positive separation axis at interval ${i - 1}, rows ${left[k]} and ${right[k]}.`,
            });
            continue;
          }
          stations[start + k]!.guards.push({ a: left[k]!, b: right[k]!, axis });
        }
      }
    };
    protect(paths[0]!, paths[1]!);
    if (paths.length === 4) {
      protect(paths[2]!, paths[3]!);
      // Both surfaces of a lid move together at a rejected station.
      protect(paths[0]!, paths[2]!);
      protect(paths[1]!, paths[3]!);
    }
  };
  if (rims.slit) record("slit", rims.slit);
  for (const suffix of ["", ".right"]) {
    const front = rims["lid.front" + suffix], back = rims["lid.back" + suffix];
    if (front && back && front[0].length === back[0].length)
      record("lid" + suffix, [...front, ...back]);
    else {
      if (front) record("lid.front" + suffix, front);
      if (back) record("lid.back" + suffix, back);
    }
  }
  return (refuse): void => {
    for (const { name, index, rows, guards, unresolved } of stations) {
      if (unresolved) {
        for (const v of rows) refuse(v, original.get(v)!);
        continue;
      }
      for (const { a, b, axis } of guards) {
        const gap: number = AutoMovieGeometrySolidVector.dot(axis, AutoMovieGeometrySolidVector.sub(position(a), position(b)));
        if (gap > 0) continue;
        const before: number = AutoMovieGeometrySolidVector.dot(axis, AutoMovieGeometrySolidVector.sub(original.get(a)!, original.get(b)!));
        notes.push({
          node: name, contract: "the projected margins retain their material order",
          detail: `Station ${index}, rows ${a} and ${b} at (${position(a).join(", ")}) mm. ` +
            `Signed gap ${gap} mm must be positive. Retained the drawing with ${before} mm clearance.`,
        });
        for (const v of rows) refuse(v, original.get(v)!);
        break;
      }
    }
  };
}
