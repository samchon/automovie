import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import type { IHumanBandFindings } from "./IHumanBandFindings";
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
 * the residual, or the actual chord is within the requested error in millimetres.
 */
export function fitHumanBandSections(
  band: IHumanLimbForm.IReach["band"], places: number[], rows: Point[][],
  at: (place: number, column: number) => Point,
  findings?: IHumanBandFindings,
  tolerance: number = 1000 * HUMAN_SKIN_ACCURACY,
): void {
  if (!band) return;
  const low: number = Math.min(band.from, band.to);
  const high: number = Math.max(band.from, band.to);
  const limit: number = tolerance * tolerance;
  let largest: number = limit;
  let station: number = 0;
  let column: number = 0;
  let reason: string = "";
  const refine = (i: number, previous: number, depth: number, known?: Point[]): void => {
    const from: number = places[i]!;
    const to: number = places[i + 1]!;
    const middle: number = (from + to) / 2;
    if (middle <= from || middle >= to) return;
    const a = rows[i]!;
    const b = rows[i + 1]!;
    const row: Point[] = known ?? [];
    let worst: number = 0;
    let witness: number = 0;
    let location: number = middle;
    const measure = (place: number, sample: Point[]): void => {
      for (let k = 0; k < a.length; ++k) {
        const p = a[k]!;
        const q = b[k]!;
        const r = sample[k] ?? (sample[k] = at(place, k));
        const x = q[0] - p[0];
        const y = q[1] - p[1];
        const z = q[2] - p[2];
        const dx = r[0] - p[0];
        const dy = r[1] - p[1];
        const dz = r[2] - p[2];
        const advance = x * dx + y * dy + z * dz;
        const t = advance <= 0 ? 0 : Math.min(1, advance / (x * x + y * y + z * z));
        const u = dx - x * t;
        const v = dy - y * t;
        const w = dz - z * t;
        const residual = u * u + v * v + w * w;
        if (residual > worst) {
          worst = residual;
          witness = k;
          location = place;
        }
      }
    };
    measure(middle, row);
    let first: Point[] | undefined;
    let last: Point[] | undefined;
    // A reversed curvature can place the midpoint directly on the
    // chord. Opposing offsets of the adjacent guards identify those
    // rulings. Reuse both readings as the children's middle sections.
    if (worst <= limit && crossesChord(rows, i)) {
      first = [];
      last = [];
      measure((from + middle) / 2, first);
      measure((middle + to) / 2, last);
    }
    if (worst <= limit) return;
    // Beyond a binary64 significand of subdivisions the original
    // interval no longer gives a reliable distinct material address.
    if (depth >= 53 || worst >= previous || !canSplitHumanSection(a, row, b)) {
      if (worst > largest) {
        largest = worst;
        station = location;
        column = witness;
        reason = depth >= 53 ? "the subdivision limit was reached"
          : worst >= previous ? "the residual did not decrease" : "the split would fold the strip";
      }
      return;
    }
    rows.splice(i + 1, 0, row);
    places.splice(i + 1, 0, middle);
    // A halved material interval need not halve either physical chord.
    // In particular, the first and last sections can nearly coincide
    // across a returning fold. Test each child against its own ruling.
    // Splitting at an inflection separates the lobes but leaves
    // their original errors unchanged. Compare each lobe with its
    // own descendants once it has a midpoint of its own.
    const bound = first ? Infinity : worst;
    refine(i + 1, bound, depth + 1, last);
    refine(i, bound, depth + 1, first);
  };
  for (let i = places.length - 2; i >= 0; --i) {
    if (places[i]! < low || places[i + 1]! > high) continue;
    refine(i, Infinity, 0);
  }
  if (findings && largest > limit) findings.notes.push({
    node: findings.node,
    contract: "the section chords follow the fitted joint band",
    detail: `At station ${station}, column ${column}, the chord misses the fitted band by ${Math.sqrt(largest)} mm (limit ${tolerance} mm). Kept the guards because ${reason}.`,
  });
}

/** Compare offsets in the plane normal to each material chord. */
function crossesChord(rows: readonly Point[][], i: number): boolean {
  const before = rows[i - 1];
  const after = rows[i + 2];
  if (!before || !after) return true;
  for (let k = 0; k < before.length; ++k) {
    const p = rows[i]![k]!;
    const q = rows[i + 1]![k]!;
    const x = q[0] - p[0];
    const y = q[1] - p[1];
    const z = q[2] - p[2];
    const a = before[k]![0] - p[0];
    const b = before[k]![1] - p[1];
    const c = before[k]![2] - p[2];
    const u = after[k]![0] - q[0];
    const v = after[k]![1] - q[1];
    const w = after[k]![2] - q[2];
    if ((a * u + b * v + c * w) * (x * x + y * y + z * z)
      < (x * a + y * b + z * c) * (x * u + y * v + z * w)) return true;
  }
  return false;
}
