import type { IAutoMovieFilmStack } from "@automovie/interface";

/** The part of the film's picture that a window takes, from 0 to 1. */
export function windowArea(
  { place, matte }: IAutoMovieFilmStack.IWindow,
): number {
  const area: number = (place.right - place.left) * (place.bottom - place.top);
  if (!matte) return area;
  let twice: number = 0;
  for (const [i, { x, y }] of matte.entries()) {
    const next: typeof matte[number] = matte[(i + 1) % matte.length]!;
    twice += x * next.y - next.x * y;
  }
  return area * Math.abs(twice) / 2;
}
