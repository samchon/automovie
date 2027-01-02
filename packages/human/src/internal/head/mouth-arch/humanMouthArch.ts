import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import type { IHumanMouthArchPoint } from "./IHumanMouthArchPoint";
import { humanMouthArchFrame } from "./humanMouthArchFrame";
import { humanMouthArchLine } from "./humanMouthArchLine";

/**
 * The upper arch through the contact points: its half length is the
 * quadrant's arch perimeter, the sum of its crown widths, and its first
 * molars' mesiobuccal cusps, a quarter of the molar past its mesial contact
 * and a quarter of its depth outside the curve, stand their own
 * distance apart. Two conditions fix width and depth. For a fixed depth/width
 * ratio the arch scales with its width, so its length at unit width gives the
 * width directly. The search for the ratio halves its interval until the depth can
 * move by a tenth of the accuracy only.
 *
 * An intermolar distance that no ratio of the search gives ends at the nearest one.
 *
 * @param teeth One quadrant's crowns from the central incisor back.
 * @param intermolar Distance between the first molars' mesiobuccal cusps, mm.
 * @param accuracy Greatest distance between the walked chords and the arch, mm.
 * @returns The arch.
 */
export function humanMouthArch(
  teeth: readonly IAutoMovieHumanMouthPrior.ITooth[],
  intermolar: number,
  accuracy: number,
): IHumanMouthArch.IArch {
  const lengthOf = (row: readonly IAutoMovieHumanMouthPrior.ITooth[]): number =>
    row.reduce((sum: number, { width }): number => sum + width, 0);
  const total: number = lengthOf(teeth);
  // Without a molar the last tooth takes its part.
  const found: number = teeth.findIndex(
    ({ kind }): boolean => kind === "molar",
  );
  const molar: number = found < 0 ? teeth.length - 1 : found;
  const cusp: number = lengthOf(teeth.slice(0, molar)) +
    teeth[molar]!.width / 4;
  const buccal: number = teeth[molar]!.depth / 4;

  // Half an arch is at least half its width long, so no arch is wider than this.
  const widest: number = 2 * total;
  const sampleUnit = (ratio: number): {
    readonly arch: IHumanMouthArch.IArch;
    readonly line: readonly IHumanMouthArchPoint[];
    readonly chords: readonly number[];
    readonly length: number;
  } => {
    const unit: IHumanMouthArch.IArch = { width: 1, depth: ratio };
    const line: IHumanMouthArchPoint[] = humanMouthArchLine(
      unit,
      0,
      accuracy / widest,
    );
    const chords: number[] = new Array<number>(Math.max(0, line.length - 1));
    let length: number = 0;
    for (let i: number = 1; i < line.length; ++i) {
      const chord: number = AutoMovieGeometryMath.hypot(
        line[i]!.lateral - line[i - 1]!.lateral,
        line[i]!.depth - line[i - 1]!.depth,
      );
      chords[i - 1] = chord;
      length += chord;
    }
    const width: number = total / length;
    return { arch: { width, depth: ratio * width }, line, chords, length };
  };
  let [lo, hi]: readonly [number, number] = RATIOS;
  while ((hi - lo) * widest > accuracy / 10) {
    const ratio: number = (lo + hi) / 2;
    // Two neighbouring numbers have none between them.
    if (ratio === lo || ratio === hi) break;
    // A uniform scale by `width` preserves unit normals and relative arc lengths,
    // so walk the already-subdivided unit curve directly instead of rebuilding it.
    const { arch, line, chords } = sampleUnit(ratio);
    const target: number = cusp / arch.width;
    let travelled: number = 0;
    let lateral: number;
    let outX: number;
    let k: number = 0;
    while (k < chords.length && travelled + chords[k]! < target) {
      travelled += chords[k]!;
      ++k;
    }
    if (k < chords.length) {
      const from: IHumanMouthArchPoint = line[k]!;
      const to: IHumanMouthArchPoint = line[k + 1]!;
      const chord: number = chords[k]!;
      const share: number = chord > 0 ? (target - travelled) / chord : 0;
      const frame = humanMouthArchFrame(
        arch,
        arch.width * (from.origin + share * (to.origin - from.origin)),
        0,
      );
      lateral = arch.width * (from.lateral + share * (to.lateral - from.lateral));
      outX = frame.out[0];
    } else {
      const last: IHumanMouthArchPoint = line[line.length - 1]!;
      const past: number = target - travelled;
      lateral = arch.width * (last.lateral + past * last.along[0]);
      outX = last.out[0];
    }
    // A deeper arch for the same length is narrower at the molars.
    if ((lateral + buccal * outX) * 2 > intermolar) lo = ratio;
    else hi = ratio;
  }
  return sampleUnit((lo + hi) / 2).arch;
}

/**
 * Depths of an arch in its widths between which the search runs, from almost a
 * straight row to a narrow snout.
 */
const RATIOS: readonly [number, number] = [0.1, 2];
