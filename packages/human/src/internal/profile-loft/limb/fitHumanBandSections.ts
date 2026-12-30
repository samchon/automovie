import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { canSplitHumanSection } from "./canSplitHumanSection";

type Point = AutoMovieVector3Tuple;

/**
 * Restore the curved takeoff of a joint between its fixed sections.
 *
 * Measure the discrepancy perpendicular to each ruling, so a change
 * of speed along a straight generator costs no new section. A split
 * keeps all of the old contours. Both children must still face the
 * same sheet. Stop where halving the guard interval no longer reduces
 * the residual, or the actual chord is within the physical tolerance.
 */
export function fitHumanBandSections(
  band: IHumanLimbForm.IReach["band"], places: number[], rows: Point[][],
  at: (place: number, column: number) => Point,
  findings?: fitHumanBandSections.IFindings,
): void {
  if (!band) return;
  const low: number = Math.min(band.from, band.to);
  const high: number = Math.max(band.from, band.to);
  const tolerance: number = 1000 * HUMAN_SKIN_ACCURACY;
  const limit: number = tolerance * tolerance;
  let largest: number = limit;
  let station: number = 0;
  let column: number = 0;
  let reason: string = "";
  const refine = (i: number, previous: number, span: number): void => {
    const from: number = places[i]!;
    const to: number = places[i + 1]!;
    const middle: number = (from + to) / 2;
    if (!(from < middle && middle < to)) return;
    const a = rows[i]!;
    const b = rows[i + 1]!;
    const row: Point[] = [];
    let worst: number = 0;
    let witness: number = 0;
    for (let k = 0; k < a.length; ++k) {
      const chord = V.sub(b[k]!, a[k]!);
      const square: number = V.dot(chord, chord);
      const point = at(middle, k);
      const delta = V.sub(point, a[k]!);
      const advance = V.dot(delta, chord);
      // A collapsed or reversed ruling can fail the orientation
      // guard. Still measure its distance to the finite segment.
      const residual: number = advance <= 0 ? V.dot(delta, delta)
        : advance >= square ? V.dot(delta, delta) - 2 * advance + square
        : V.dot(delta, delta) - advance * advance / square;
      if (residual > worst) {
        worst = residual;
        witness = k;
      }
      row.push(point);
    }
    if (worst <= limit) return;
    if (worst >= previous || !canSplitHumanSection(a, row, b)) {
      if (worst > largest) {
        largest = worst;
        station = middle;
        column = witness;
        reason = worst >= previous ? "the residual did not decrease" : "the split would fold the strip";
      }
      return;
    }
    rows.splice(i + 1, 0, row);
    places.splice(i + 1, 0, middle);
    if (span / 2 > tolerance) {
      refine(i + 1, worst, span / 2);
      refine(i, worst, span / 2);
    }
  };
  for (let i = places.length - 2; i >= 0; --i) {
    if (places[i]! < low || places[i + 1]! > high) continue;
    let span: number = 0;
    const a = rows[i]!;
    const b = rows[i + 1]!;
    for (let k = 0; k < a.length; ++k) span = Math.max(span, V.distance(a[k]!, b[k]!));
    if (span > tolerance) refine(i, Infinity, span);
  }
  if (findings && largest > limit) findings.notes.push({
    node: findings.node,
    contract: "the section chords follow the fitted joint band",
    detail: `At station ${station}, column ${column}, the chord misses the fitted band by ${Math.sqrt(largest)} mm (limit ${tolerance} mm). Kept the guards because ${reason}.`,
  });
}

export namespace fitHumanBandSections {
  /** The body drawing adds the side to each finding after independent fits. */
  export interface IFindings {
    readonly node: string;
    readonly notes: IAutoMovieConstructionDiagnostic[];
  }
}
