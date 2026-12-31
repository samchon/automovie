import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigRangeBy } from "@automovie/interface";

import type { IHumanJointLimits } from "../humanoid-rom/IHumanJointLimits";
import { ROW_MISS } from "./ROW_MISS";

/**
 * The abduction of a joint at each flexion, where flexion opens it further or a cone holds both
 * together.
 *
 * The cone is that of the skin: `2 acos(cos(flexion / 2) cos(abduction / 2))` stays within
 * `swingDeg`. Solved for one of both angles it is a range that depends on the other, so the rig
 * needs no other joint for it. Abduction keeps nothing where flexion alone uses up the cone.
 *
 * @returns The rows, or `null` where the range is the same at every flexion.
 */
export function coneRows(
  { flexion, abduction, abductionFlexed, swingDeg }: IHumanJointLimits,
): readonly IAutoMovieRigRangeBy.IRow[] | null {
  if (!flexion || !abduction) return null;
  const { min, max } = abduction;
  const greatest = Math.max(max, abductionFlexed?.max ?? max);
  const lowest = Math.min(min, abductionFlexed?.min ?? min);
  const openedAt = abductionFlexed?.flexion;
  const first = flexion.min;
  const last = flexion.max;
  const pole = swingDeg ?? 180;
  const whole = swingDeg === undefined || swingDeg === null ? 0 : AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(pole / 2));
  // The cone is even. The same angle can be an opening switch, a
  // flexion endpoint and the input of both signed bounds.
  const widths = new Map<number, number>();
  const bound = swingDeg !== undefined && swingDeg !== null &&
    Math.max(greatest, -lowest) > beside(Math.max(Math.abs(first), Math.abs(last)));
  if (!abductionFlexed && !bound) return null;
  const rows: IAutoMovieRigRangeBy.IRow[] = [row(first)];
  if (first === last) return rows;

  const ends = new Set<number>([last]);
  if (openedAt !== undefined) {
    split(0);
    split(openedAt);
  }
  if (bound) {
    // The cone meets a constant ceiling at its inverse, the same law
    // with the two axes exchanged. Beyond either pole it stays closed.
    for (const limit of [pole, beside(max), beside(-min), beside(greatest), beside(-lowest)]) {
      split(-limit);
      split(limit);
    }
  }
  for (const end of [...ends].sort((a, b) => a - b))
    append(rows[rows.length - 1]!, row(end));
  return rows;

  function split(at: number): void {
    if (at > first && at < last) ends.add(at);
  }

  function beside(angle: number): number {
    const at = Math.abs(angle);
    if (at >= pole) return 0;
    const known = widths.get(at);
    if (known !== undefined) return known;
    const half = AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(at / 2));
    const width = whole >= half ? 0 : 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.acos(whole / half));
    widths.set(at, width);
    return width;
  }

  function row(at: number): IAutoMovieRigRangeBy.IRow {
    const share = openedAt === undefined ? 0 : Math.min(1, Math.max(0, at / openedAt));
    const width = bound ? beside(at) : 180;
    return {
      at,
      least: 0 - Math.min(-min + share * (min - lowest), width),
      most: Math.min(max + share * (greatest - max), width),
    };
  }

  function append(a: IAutoMovieRigRangeBy.IRow, b: IAutoMovieRigRangeBy.IRow): void {
    // Within the cone, acos(c / cos(x)) is concave for c >= 0.
    // Its minimum with an affine opening is concave too, including
    // where the two cross. The gap above the chord is zero at both
    // ends, so its midpoint is at least half its maximum anywhere.
    // This bound still holds at the vertical tangent at the pole.
    if (bound && a.at < pole && b.at > -pole) {
      const at = a.at + (b.at - a.at) / 2;
      if (a.at < at && at < b.at) {
        const middle = row(at);
        const lower = a.least + b.least - 2 * middle.least;
        const upper = 2 * middle.most - a.most - b.most;
        if (Math.max(lower, upper) > ROW_MISS) {
          append(a, middle);
          append(middle, b);
          return;
        }
      }
    }
    rows.push(b);
  }
}
