import type { IAutoMovieModelShapeTube } from "@automovie/interface";

/**
 * The bore and the outside of a tube at one height, straight from one station to the next.
 *
 * @param flare How much of the way from the foot's radii to the rim's they have come, in
 *   place of what the tube has at that height.
 */
export function tubeWallAt(
  { stations: stated }: IAutoMovieModelShapeTube,
  height: number,
  flare?: number,
): { readonly inner: number; readonly outer: number } {
  const stations: readonly IAutoMovieModelShapeTube.IStation[] = [...stated].sort((a, b) => a.y - b.y);
  if (flare !== undefined) return between(stations[0]!, stations.at(-1)!, flare);
  const above: number = stations.findIndex(({ y }) => y >= height);
  const to: IAutoMovieModelShapeTube.IStation = stations.at(above)!;
  const from: IAutoMovieModelShapeTube.IStation = stations[Math.max(0, (above < 0 ? stations.length : above) - 1)]!;
  return between(from, to, to.y > from.y ? Math.min(1, Math.max(0, (height - from.y) / (to.y - from.y))) : 1);
}

function between(
  from: IAutoMovieModelShapeTube.IStation,
  to: IAutoMovieModelShapeTube.IStation,
  share: number,
): { readonly inner: number; readonly outer: number } {
  const mix = (a: number, b: number): number => a + (b - a) * share;
  return { inner: mix(from.inner ?? 0, to.inner ?? 0), outer: mix(from.outer, to.outer) };
}
