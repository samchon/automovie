import { AutoMovieGeometryIllinois, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Directions between two points of the tape, in degrees. */
const TURN: number = 3;
/** The tape's plane is met this closely, in millimetres. */
const PLANE: number = 1e-3;
const ROUNDS: number = 30;

/**
 * Length of a tape round the base of the neck, in millimetres.
 *
 * The tape lies in the plane through both side neck points and cervicale, touches the
 * skin and spans its hollows. Its front lies where that plane meets the neck, above
 * suprasternale.
 *
 * ANSUR 1988 lays a steel tape "over the drawn lateral and anterior neck landmarks" and
 * marks the front one at its lower edge, on the neck above the notch. ESTIMATE: the survey
 * says of the back only that the tape goes across it. Cervicale stands for that place.
 *
 * @param at Skin of the neck, the same on both sides.
 * @param places Places of the sections that hold cervicale and the side neck points, and the two between which the tape lies.
 */
export function tapeHumanNeckBase(
  at: IHumanLimbTube["at"],
  { cervicale, sideNeck, low, high }: {
    readonly cervicale: number; readonly sideNeck: number; readonly low: number; readonly high: number;
  },
): number {
  const back: AutoMovieVector3Tuple = at(cervicale, -90);
  let side: AutoMovieVector3Tuple = at(sideNeck, 0);
  for (let turn: number = TURN - 90; turn < 90; turn += TURN) {
    const point: AutoMovieVector3Tuple = at(sideNeck, turn);
    if (point[0] > side[0]) side = point;
  }
  const way: AutoMovieVector3Tuple = [0, side[1] - back[1], side[2] - back[2]];
  const reach: number = V.norm(way);
  const normal: AutoMovieVector3Tuple = [0, way[2] / reach, -way[1] / reach];
  const points: [number, number][] = [[0, 0], [side[0], reach], [-side[0], reach]];
  for (let turn: number = TURN - 90; turn <= 90; turn += TURN) {
    const met: number | null = AutoMovieGeometryIllinois.root(
      (place) => V.dot(normal, V.sub(at(place, turn), back)), low, high, PLANE, ROUNDS);
    if (met === null) continue;
    const point: AutoMovieVector3Tuple = at(met, turn);
    // Under the side neck points the shoulders stand out beside the neck.
    if (point[0] > side[0]) continue;
    const along: number = V.dot(way, V.sub(point, back)) / reach;
    points.push([point[0], along], [-point[0], along]);
  }
  return tapeHumanPoints(points);
}
