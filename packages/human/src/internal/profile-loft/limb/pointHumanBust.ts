import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";

/**
 * How far the foremost skin of the left half of a chest stands beside the median, in the unit of the section.
 *
 * The skin runs nearly level there, so the place is that of the top of a parabola through the foremost direction and both beside it.
 *
 * @param radii From the middle of the section to the skin at `0..359` degrees.
 */
export function pointHumanBust(radii: ArrayLike<number>): number {
  const ahead = (degree: number): number => radii[degree]! * HUMAN_TAPE_DIRECTIONS[degree]!.sin;
  const aside = (degree: number): number => radii[degree]! * HUMAN_TAPE_DIRECTIONS[degree]!.cos;
  let top: number = 1;
  for (let degree: number = 2; degree < 90; ++degree) if (ahead(degree) > ahead(top)) top = degree;
  const [before, at, after]: number[] = [top - 1, top, top + 1].map(ahead);
  const bend: number = before! - 2 * at! + after!;
  const off: number = bend < 0 ? Math.max(-1, Math.min(1, (before! - after!) / (2 * bend))) : 0;
  return aside(top) + off * (aside(top + 1) - aside(top - 1)) / 2 + off * off * (aside(top + 1) - 2 * aside(top) + aside(top - 1)) / 2;
}
