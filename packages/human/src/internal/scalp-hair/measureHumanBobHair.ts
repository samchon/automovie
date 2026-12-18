import type { IHumanBobRoot } from "./IHumanBobRoot";

/**
 * Estimate how long one hair of a bob is from its root to the hem.
 *
 * Ported from `estimate_hair_length_matrix` in CharBaby's
 * src/charbaby/hair/length_matrix_comb.py at 047e164d (MIT, Copyright (c) 2026
 * charbaby contributors): the arc swept round the head, the way out to the
 * style's outer radius and the drop to the hem. Without an observed hair shell
 * the source takes one radius of 125 mm. Its median per scalp cell is a report,
 * and its neighbourhood average is left out, because the level cut decides
 * where a hair ends and this length only sets its step.
 *
 * @param root Root about the scalp's centre.
 * @param hem Height of the level cut above that centre, metres.
 * @param skull Median distance of the roots from that centre, metres.
 * @param loft Lift of the top layer, metres.
 * @returns Metres, from 65 to 450 mm.
 */
export function measureHumanBobHair(
  root: IHumanBobRoot,
  hem: number,
  skull: number,
  loft: number,
): number {
  const { offset: [left, back, up], polar, bearing, layer, exit }: IHumanBobRoot = root;
  const front: number = Math.max(0, (76 - Math.abs(bearing)) / 76);
  const swept: number = Math.abs(bearings(exit - bearing)) * DEGREE;
  const radius: number = Math.hypot(left, back);
  const round: number = swept *
    (Math.max(radius, 0.55 * skull) + layer * loft) *
    (0.72 + 0.28 * Math.sin(Math.min(95, Math.max(15, polar)) * DEGREE));
  const out: number = Math.max(0, 0.125 - radius) *
    (0.75 + 0.45 * Math.cos(Math.min(90, polar) * DEGREE));
  const across: number = round + out;
  const drop: number = Math.max(0.055, up - hem);
  const share: number = 0.24 + 0.18 * front;
  const length: number = 0.94 *
    ((1 - share) * Math.hypot(across, drop) + share * (across + drop));
  return Math.min(0.45, Math.max(0.065, length));
}

const DEGREE: number = Math.PI / 180;

/** Wrap a difference of bearings into the half turn either way. */
function bearings(value: number): number {
  return value - 360 * Math.round(value / 360);
}
