import type { IAutoMovieHumanPalmPalmarSector } from "@automovie/interface";

import { HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE } from "./HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE";

/**
 * Points of the sector's arc from the first side guide to the second,
 * a half ellipse through the pad's deepest point.
 *
 * @param input The sector's inputs.
 * @param count Points, at least 2.
 */
export function humanPalmPalmarSectorArc(
  input: IAutoMovieHumanPalmPalmarSector.IInput,
  count: number,
): IAutoMovieHumanPalmPalmarSector.ArcResult {
  const [a, b] = input.sides;
  const mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const half: number = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  const depth: number = HUMAN_PALM_PALMAR_SECTOR_PAD_SHARE * half;
  const ex: number = (a[0] - mid[0]) / half;
  const ey: number = (a[1] - mid[1]) / half;

  // The ellipse's long axis is the chord between the guides; its short axis
  // is square to it, turned to the side that points toward the palm
  // (positive `c`), and the pad never rises above the bone's palmar line.
  const toward: number = ex >= 0 ? 1 : -1;
  return Array.from(
    { length: count },
    (_: unknown, k: number): [number, number] => {
      const t: number = (Math.PI * k) / (count - 1);
      const along: number = half * Math.cos(t);
      const pad: number = toward * depth * Math.sin(t);
      return [
        mid[0] + along * ex - pad * ey,
        Math.max(input.bone, mid[1] + along * ey + pad * ex),
      ];
    },
  );
}
