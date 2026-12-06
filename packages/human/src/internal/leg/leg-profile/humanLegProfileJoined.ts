import type { IAutoMovieHumanLegProfile } from "@automovie/interface";

/**
 * Knots with the end rings put in: knots on or past a ring dropped, a knot
 * nearer to a ring than half its pitch to its other neighbour dropped, the
 * ring added.
 *
 * @param knots The table's knots, increasing in station.
 * @param bottom The ring under the knots, or undefined.
 * @param top The ring above the knots, or undefined.
 * @returns Strictly increasing knots.
 */
export function humanLegProfileJoined(
  knots: readonly IAutoMovieHumanLegProfile.IKnot[],
  bottom: IAutoMovieHumanLegProfile.IKnot | undefined,
  top: IAutoMovieHumanLegProfile.IKnot | undefined,
): IAutoMovieHumanLegProfile.IKnot[] {
  let out: IAutoMovieHumanLegProfile.IKnot[] = [...knots];
  if (bottom !== undefined) {
    out = out.filter(
      (k: IAutoMovieHumanLegProfile.IKnot): boolean => k.at > bottom.at,
    );
    while (
      out.length >= 2 &&
      out[0]!.at - bottom.at < (out[1]!.at - out[0]!.at) / 2
    )
      out.shift();
    out.unshift(bottom);
  }
  if (top !== undefined) {
    out = out.filter(
      (k: IAutoMovieHumanLegProfile.IKnot): boolean => k.at < top.at,
    );
    while (
      out.length >= 2 &&
      top.at - out[out.length - 1]!.at <
        (out[out.length - 1]!.at - out[out.length - 2]!.at) / 2
    )
      out.pop();
    out.push(top);
  }
  return out;
}
