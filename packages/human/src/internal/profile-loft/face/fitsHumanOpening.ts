import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { humanNostrilCentre } from "./humanNostrilCentre";

/**
 * A replacement cut must straddle its site and have open sections wound in
 * the direction of the measured cut. Both section planes have a horizontal
 * x axis. Count crossings in that plane to locate the eye or nostril centre.
 */
export function fitsHumanOpening(
  { rows, detail, start, end }: IHumanSkinSketch,
  site: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  winding: 1 | -1,
  tilt?: number,
): boolean {
  if (!start || !end || detail <= 0 || rows.length < 2 || rows[0]!.length < 3)
    return false;
  if (
    V.dot(V.sub(start, site), direction) >= 0 ||
    V.dot(V.sub(end, site), direction) <= 0
  )
    return false;
  const height = (point: AutoMovieVector3Tuple): number =>
    (point[1] - site[1]) * direction[2] - (point[2] - site[2]) * direction[1];
  let prior: IHumanSkinSketch["rows"][number] | undefined;
  for (const row of rows) {
    if (row.length !== rows[0]!.length) return false;
    let previous: AutoMovieVector3Tuple = row.at(-1)!;
    let y: number = height(previous);
    // In a nostril y is minus the distance ahead. Undo the tilt before
    // following the medial lean of the passage at this section.
    const centre: number = tilt === undefined
      ? site[0]
      : humanNostrilCentre(
          site[0],
          tilt * y - V.dot(V.sub(previous, site), direction),
        );
    let x: number = previous[0] - centre;
    let area: number = 0;
    let turns: number = 0;
    let distinct: boolean = !prior;
    for (let i: number = 0; i < row.length; ++i) {
      const point: AutoMovieVector3Tuple = row[i]!;
      if (!distinct) {
        const other: AutoMovieVector3Tuple = prior![i]!;
        distinct =
          point[0] !== other[0] || point[1] !== other[1] || point[2] !== other[2];
      }
      if (
        point[0] === previous[0] &&
        point[1] === previous[1] &&
        point[2] === previous[2]
      )
        return false;
      const nextX: number = point[0] - centre;
      const nextY: number = height(point);
      const cross: number = x * nextY - y * nextX;
      area += cross;
      if (y <= 0 && nextY > 0 && cross > 0) ++turns;
      if (y > 0 && nextY <= 0 && cross < 0) --turns;
      previous = point;
      x = nextX;
      y = nextY;
    }
    if (!distinct || turns !== winding || winding * area <= 0) return false;
    prior = row;
  }
  return true;
}
