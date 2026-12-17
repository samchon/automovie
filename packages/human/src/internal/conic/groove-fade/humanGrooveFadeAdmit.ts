import type { AutoMovieHumanGrooveFade } from "../../../generation/body/surface/AutoMovieHumanGrooveFade";

/** Refuses a groove without a positive half width and depth, or a turn outside (0, pi / 2). */
export function humanGrooveFadeAdmit(
  groove: AutoMovieHumanGrooveFade.IGroove,
): void {
  if (
    groove.half <= 0 ||
    groove.depth <= 0 ||
    groove.turn <= 0 ||
    groove.turn >= Math.PI / 2
  )
    throw new Error("groove fade: a groove needs a positive half width and depth and a turn inside (0, pi / 2)");
}
