import type { IAutoMovieGarmentLimit } from "@automovie/interface";

/** What a pocket's slit keeps of the figures that its author states. */
export function slitLimits(
  path: string,
  { gap, plies }: { readonly gap?: number; readonly plies?: number },
): IAutoMovieGarmentLimit[] {
  return [
    ...(gap === undefined
      ? []
      : [{ path: `${path}.gap`, value: gap, above: 0, below: 1, reason: "both lips of a mouth have places of their own" }]),
    ...(plies === undefined
      ? []
      : [{ path: `${path}.plies`, value: plies, minimum: 1, reason: "a lip is of one cloth or more" }]),
  ];
}
