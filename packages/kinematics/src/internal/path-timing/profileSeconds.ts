import type { ITimingProfile } from "./ITimingProfile";

/** Seconds that a profile takes, infinite when it stands in a whole cell. */
export function profileSeconds(
  { places, squares }: Pick<ITimingProfile, "places" | "squares">,
): number {
  let seconds: number = 0;
  for (let cell: number = 0; cell < places.length - 1; ++cell)
    seconds +=
      (2 *
      (places[cell +
      1] -
      places[cell])) / (Math.sqrt(squares[cell]) +
      Math.sqrt(squares[cell + 1]));
  return seconds;
}
