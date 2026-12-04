import { AutoMovieHumanPathRuns } from "../../../generation/AutoMovieHumanPathRuns";

import { WINDOW_MM } from "./WINDOW_MM";
import { NECK_END } from "./NECK_END";
import { NECK_START } from "./NECK_START";

/*
 * The neck's level move per millimetre of its change at an f1 station, with
 * its first two derivatives: 0 up to suprasternale, 1 from the neck's side
 * top up.
 */
export function neckMove(s: number): [number, number, number] {
  const a: [number, number, number] = AutoMovieHumanPathRuns.rounded(
    s,
    NECK_START,
    WINDOW_MM,
  );
  const b: [number, number, number] = AutoMovieHumanPathRuns.rounded(
    s,
    NECK_END,
    WINDOW_MM,
  );
  const run: number = NECK_END - NECK_START;
  return [(a[0] - b[0]) / run, (a[1] - b[1]) / run, (a[2] - b[2]) / run];
}
