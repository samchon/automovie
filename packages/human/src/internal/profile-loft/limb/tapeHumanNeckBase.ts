import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { findHumanNeckSide } from "./findHumanNeckSide";
import { tapeHumanPoints } from "./tapeHumanPoints";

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
 * @param places Place of the section that holds cervicale, height of the side neck points in millimetres, and the two
 *   places between which the tape lies.
 */
export function tapeHumanNeckBase(
  at: IHumanLimbTube["at"],
  { cervicale, sideNeck, low, high }: {
    readonly cervicale: number; readonly sideNeck: number; readonly low: number; readonly high: number;
  },
): { readonly girth: number | null; readonly missing?: number; readonly back: AutoMovieVector3Tuple; readonly middle: AutoMovieVector3Tuple } {
  const back: AutoMovieVector3Tuple = at(cervicale, -90);
  const side: AutoMovieVector3Tuple = findHumanNeckSide.locate(at, { sideNeck, low, high }, true)?.point ??
    [0, sideNeck, back[2]];
  const way: AutoMovieVector3Tuple = [0, side[1] - back[1], side[2] - back[2]];
  const reach: number = AutoMovieGeometrySolidVector.norm(way);
  const middle: AutoMovieVector3Tuple = [0, side[1], side[2]];
  if (reach === 0 || side[0] === 0)
    return { girth: null, back, middle, missing: 0 };
  const ny: number = way[2] / reach;
  const nz: number = -way[1] / reach;
  const offset = (p: AutoMovieVector3Tuple): number => ny * (p[1] - back[1]) + nz * (p[2] - back[2]);
  const points: [number, number][] = [
    [0, 0],
    [side[0], reach],
    [-side[0], reach],
  ];
  let previous: readonly [number, number] = [0, 0];
  let prevMet: number = cervicale;
  let prevStep: number = 0;
  const near: number = NEAR * (high - low);
  for (let turn: number = TURN - 90; turn <= 90; turn += TURN) {
    let lastPlace: number | undefined;
    let lastPoint: AutoMovieVector3Tuple = back;
    const off = (place: number): number => {
      lastPlace = place;
      lastPoint = at(place, turn);
      return offset(lastPoint);
    };
    const guess: number = Math.max(low, Math.min(high, prevMet + prevStep));
    let met: number | null;
    if (Math.abs(off(guess)) <= PLANE) {
      met = guess;
    } else {
      met = AutoMovieGeometryIllinois.root(off, Math.max(low, guess - near), Math.min(high, guess + near), PLANE, ROUNDS)
        ?? AutoMovieGeometryIllinois.root(off, low, high, PLANE, ROUNDS);
    }
    if (met === null) return { girth: null, back, middle, missing: turn };
    prevStep = met - prevMet;
    prevMet = met;
    const point: AutoMovieVector3Tuple = Object.is(met, lastPlace) ? lastPoint : at(met, turn);
    // Under the side neck points the shoulders stand out beside the neck.
    if (Math.abs(offset(point)) > PLANE)
      return { girth: null, back, middle, missing: turn };
    const along: number = (way[1] * (point[1] - back[1]) + way[2] * (point[2] - back[2])) / reach;
    // Clip the chord, not just its endpoints. As a shoulder grows
    // through a sampled ray the last supported point then moves
    // continuously along the edge instead of jumping a whole ray.
    const [x, z] = previous;
    previous = [point[0], along];
    if ((x > side[0]) !== (point[0] > side[0])) {
      const crossed = z + (along - z) * (side[0] - x) / (point[0] - x);
      if (crossed >= 0) points.push([side[0], crossed], [-side[0], crossed]);
    }
    if (point[0] > side[0] || along < 0) continue;
    points.push([point[0], along], [-point[0], along]);
  }
  return { girth: tapeHumanPoints(points), back, middle };
}
/** Directions between two points of the tape, in degrees. */
const TURN: number = 3;
/** Half-width of the warm-started bracket as a share of the search span. */
const NEAR: number = 0.08;
/** The tape's plane is met this closely, in millimetres. */
const PLANE: number = 1e-3;

const ROUNDS: number = 30;
