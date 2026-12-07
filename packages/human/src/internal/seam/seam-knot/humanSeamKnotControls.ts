import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

/**
 * The three control points `[P-, P0, P+]` that give a knot a jet: the
 * inverse of {@link knot}.
 */
export function humanSeamKnotControls(
  jet: IAutoMovieHumanSeamKnot.Jet,
  h: number,
): IAutoMovieHumanSeamKnot.ControlsResult {
  const [p, d1, d2] = jet;
  const centre: number[] = p.map(
    (v: number, k: number): number => v - (h * h * d2[k]!) / 6,
  );
  function side(sign: number): number[] {
    return p.map(
      (v: number, k: number): number =>
        v + (h * h * d2[k]!) / 3 + sign * h * d1[k]!,
    );
  }
  return [side(-1), centre, side(1)];
}
