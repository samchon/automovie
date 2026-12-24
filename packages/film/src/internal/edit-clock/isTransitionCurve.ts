import type { IAutoMovieTransitionKey } from "@automovie/interface";

/** Tell whether the keys cover the overlap once and never exceed one picture. */
export function isTransitionCurve(
  curve: readonly IAutoMovieTransitionKey[],
): boolean {
  return curve.length >= 2 && curve[0]!.at === 0 && curve.at(-1)!.at === 1 &&
    curve.every((
      { at, outgoing, incoming }: IAutoMovieTransitionKey,
      i: number,
    ): boolean =>
      (i === 0 || at > curve[i - 1]!.at) && outgoing >= 0 && incoming >= 0 && outgoing + incoming <= 1);
}
