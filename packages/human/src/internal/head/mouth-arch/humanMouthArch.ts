import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanMouthPrior } from "@automovie/interface";

import type { IHumanMouthArch } from "../IHumanMouthArch";
import type { IHumanMouthArchStep } from "./IHumanMouthArchStep";
import { humanMouthArchLine } from "./humanMouthArchLine";
import { humanMouthArchWalk } from "./humanMouthArchWalk";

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
  const sized = (ratio: number): IHumanMouthArch.IArch => {
    const line: IHumanMouthArchStep[] = humanMouthArchLine(
      { width: 1, depth: ratio },
      0,
      accuracy / widest,
    );
    let length: number = 0;
    for (let i: number = 1; i < line.length; ++i)
      length += AutoMovieGeometryMath.hypot(
        line[i]!.lateral - line[i - 1]!.lateral,
        line[i]!.depth - line[i - 1]!.depth,
      );
    const width: number = total / length;
    return { width, depth: ratio * width };
  };
  let [lo, hi]: readonly [number, number] = RATIOS;
  while ((hi - lo) * widest > accuracy / 10) {
    const ratio: number = (lo + hi) / 2;
    // Two neighbouring numbers have none between them.
    if (ratio === lo || ratio === hi) break;
    const step: IHumanMouthArchStep = humanMouthArchWalk(
      sized(ratio),
      [cusp],
      0,
      accuracy,
    )[0]!;
    // A deeper arch for the same length is narrower at the molars.
    if ((step.lateral + buccal * step.out[0]) * 2 > intermolar) lo = ratio;
    else hi = ratio;
  }
  return sized((lo + hi) / 2);
}

/**
 * Depths of an arch in its widths between which the search runs, from almost a
 * straight row to a narrow snout.
 */
const RATIOS: readonly [number, number] = [0.1, 2];
