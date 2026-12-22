import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/*
 * The grid stations of a band of a split into more than two: from the loop,
 * rows as tall as the loop's columns are apart on average, each half again as
 * tall as the one before until it reaches the declared `length / rows`, then
 * that, scaled to end at the child's rail. At a fork the loop turns a quarter
 * turn between the host's ring and the seam, and the band's columns fan through
 * that turn within a distance of the loop the size of their own spacing; rows
 * `length / rows` apart, up to 2 mm against columns 0.2 to 1 mm apart, drew the
 * band's first triangles across the fan, folded back between the host and the
 * seam (a quarter of a hand's finger forks stood as spikes).
 */
export function constructionSplitRealizeGraded(
  length: number,
  rows: number,
  loop: readonly AutoMovieVector3Tuple[],
): number[] {
  let perimeter: number = 0;
  loop.forEach((p: AutoMovieVector3Tuple, k: number): void => {
    perimeter += AutoMovieGeometrySolidVector.norm(
      AutoMovieGeometrySolidVector.sub(loop[(k + 1) % loop.length]!, p),
    );
  });
  const coarse: number = length / rows;
  const stations: number[] = [0];
  for (
    let h: number = Math.min(coarse, perimeter / loop.length);
    stations.at(-1)! < length - 1e-9;
    h = Math.min(coarse, 1.5 * h)
  )
    stations.push(stations.at(-1)! + h);
  // The last station is the band's length itself, never its scaled image: `s * (length / s)` may round past the length, outside the
  // band's own domain, and its face's grid was then refused ("unavailable source physical2"), as f1's -Z little finger's band was.
  const scale: number = length / stations.at(-1)!;
  return stations.map((s: number, k: number): number =>
    k === stations.length - 1 ? length : s * scale,
  );
}
