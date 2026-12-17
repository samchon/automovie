import type { IAutoMovieHumanArmPrior } from "@automovie/interface";

/** Distance in mm from the crossing chord midpoint to the ellipse along phi. */
export function humanHandThenarRadius(
  seat: readonly [number, number],
  thenar: IAutoMovieHumanArmPrior.IThenar,
  phi: number,
): number {
  const x: number = (seat[0] - thenar.b) / thenar.width;
  const y: number = (seat[1] - thenar.c) / thenar.depth;
  const dx: number = Math.cos(phi) / thenar.width;
  const dy: number = Math.sin(phi) / thenar.depth;
  const a: number = dx * dx + dy * dy;
  const b: number = x * dx + y * dy;
  const c: number = x * x + y * y - 1;
  return (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a;
}
