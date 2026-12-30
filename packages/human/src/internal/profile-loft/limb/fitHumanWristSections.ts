import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { canSplitHumanSection } from "./canSplitHumanSection";

type Point = AutoMovieVector3Tuple;

/**
 * Hold the radial tape through an oblique palm.
 *
 * A linear ruling between two correct sections can miss the forearm at
 * the stylion. Measure that residual on the actual tape plane. Introduce
 * a new palm section only between those two guards, with every point
 * evaluated on the original palm. Reject a split that turns a generator
 * back across the tape or fails to decrease the largest residual.
 */
export function fitHumanWristSections(
  arm: IHumanLimbTube,
  stylion: number,
  release: number,
  places: number[],
  rows: Point[][],
  at: (place: number, column: number) => Point,
  notes: IAutoMovieConstructionDiagnostic[],
  region: "palm" | "forearm" = "palm",
): void {
  const { origin, along } = arm.frame(stylion);
  const distance = (point: Point): number => V.dot(V.sub(point, origin), along);
  const tolerance: number = 1000 * HUMAN_SKIN_ACCURACY;
  let column: number = -1;
  const miss = (a: Point[], b: Point[]): number => {
    let worst: number = 0;
    for (let k = 0; k < a.length; ++k) {
      const p: Point = a[k]!;
      const q: Point = b[k]!;
      const start: number = distance(p);
      const end: number = distance(q);
      if (start > 0 || end < 0 || start === end) continue;
      const t: number = -start / (end - start);
      const point: Point = V.add(p, V.scale(V.sub(q, p), t));
      const residual = Math.abs(arm.over(point, stylion));
      if (residual > worst) {
        worst = residual;
        column = k;
      }
    }
    return worst;
  };
  let unresolved: number = 0;
  let location: string = "";
  // Each generator has one crossing in an ordered band. After a split
  // only the subinterval holding that crossing needs further work.
  const refine = (i: number, residual: number, depth: number): void => {
    if (residual <= tolerance) return;
    const low: number = places[i]!;
    const high: number = places[i + 1]!;
    const middle: number = (low + high) / 2;
    const a: Point[] = rows[i]!;
    const b: Point[] = rows[i + 1]!;
    if (depth > 0 && middle > low && middle < high) {
      const section: Point[] = a.map((_, k) => at(middle, k));
      const ordered: boolean = section.every((p, k) => {
        const x: number = distance(a[k]!);
        const y: number = distance(b[k]!);
        const z: number = distance(p);
        return x <= z && z <= y;
      });
      if (ordered) {
        const before: number = miss(a, section);
        const after: number = miss(section, b);
        if (Math.max(before, after) < residual && canSplitHumanSection(a, section, b)) {
          rows.splice(i + 1, 0, section);
          places.splice(i + 1, 0, middle);
          refine(i + 1, after, depth - 1);
          refine(i, before, depth - 1);
          return;
        }
      }
    }
    if (residual > unresolved) {
      unresolved = residual;
      miss(a, b);
      location = `${region} stations ${low} to ${high}, column ${column}`;
    }
  };
  // A terminal interval no longer than the gap tolerance cannot
  // improve a drawing by a visible amount. Bound each bisection by
  // the original longest chord in the interval.
  for (let i = places.length - 2; i >= 0; --i) {
    if (places[i + 1]! > release) continue;
    const a: Point[] = rows[i]!;
    const b: Point[] = rows[i + 1]!;
    const residual: number = miss(a, b);
    if (residual <= tolerance) continue;
    let span: number = 0;
    for (let k = 0; k < a.length; ++k) span = Math.max(span, V.distance(a[k]!, b[k]!));
    let depth: number = 0;
    while (span > tolerance && depth < 24) {
      span /= 2;
      ++depth;
    }
    refine(i, residual, depth);
  }
  if (unresolved > tolerance) notes.push({
    node: "arm", contract: "the wrist joins the palm",
    detail: `At ${location}, the remaining radial gap on the stylion plane is ${unresolved} mm (limit ${tolerance} mm).`,
  });
}
