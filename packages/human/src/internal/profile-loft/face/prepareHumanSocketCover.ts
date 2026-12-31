import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_EYE_POCKET_FILM } from "./HUMAN_EYE_POCKET_FILM";
import { HUMAN_LID_FILM } from "./HUMAN_LID_FILM";
import { intersectHumanSkinStrip } from "./intersectHumanSkinStrip";

/**
 * An edited socket need not follow the analytic globe on the temporal
 * side. Trace its front wall along the gaze axis at each lid sample.
 * Retain the fissure in front view and the difference between the two
 * films in depth. A change behind the equator leaves the lid alone.
 */
export function prepareHumanSocketCover(
  cut: IHumanSkinSketch,
  [left, up, ahead]: AutoMovieVector3Tuple,
) {
  // The ocular chart begins at its equator. Keep the same open
  // boundary when the factory edits the posterior and front together.
  const rows = cut.rows.slice(2);
  const end = cut.end!;
  const enter = intersectHumanSkinStrip({ detail: cut.detail, rows, end }, "entry");
  const film = HUMAN_LID_FILM - HUMAN_EYE_POCKET_FILM;
  let front = end[2];
  let rear = end[2];
  for (const row of rows)
    for (const point of row) {
      front = Math.max(front, point[2]);
      rear = Math.min(rear, point[2]);
    }
  return (x: number, y: number, z: number): number => {
    if (z + ahead >= front + film) return z;
    const hit = enter([left + x, up + y, front + film], [left + x, up + y, rear - film]);
    return hit ? Math.max(z, hit.point[2] - ahead + film) : z;
  };
}
