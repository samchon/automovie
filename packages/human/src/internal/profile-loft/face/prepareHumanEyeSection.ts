import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanLidOpening } from "./IHumanLidOpening";

/**
 * Equatorial outline of the pocket or a parallel layer of lid tissue.
 * The temporal extension ends at the outer canthus. Each forward ray
 * meets the sclera or corneal dome up to the conjunctival return.
 */
export function prepareHumanEyeSection(
  { shell, cornea }: Pick<IHumanLidOpening, "shell" | "cornea">,
  radius: number, axial: number, outside: number,
) {
  const outline = ([x, y]: AutoMovieVector2Tuple): AutoMovieVector2Tuple =>
    [x * (x > 0 ? outside : radius), y * radius];
  const square = (x: number, y: number): number => {
    const u: number = x / (x > 0 ? outside : radius);
    const v: number = y / radius;
    return u * u + v * v;
  };
  const surface = (x: number, y: number, deep: number): number =>
    Math.min(deep > 0 ? Math.max(deep, cornea(radius, x, y)) : deep, shell(radius, x, y));
  const front = (x: number, y: number, radialSquare: number): number =>
    surface(x, y, axial * Math.sqrt(1 - radialSquare));
  return { outline, square, surface, front };
}
