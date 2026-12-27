import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanHeadLandmarks } from "../../head/IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../../head/head-landmarks/humanHeadLandmarksOf";
import type { IHumanChinFloor } from "./IHumanChinFloor";

/**
 * Lay the floor under the chin of one person. The trunk needs it before the head is drawn, for its
 * throat may not reach the chin.
 *
 * @param eye Middle of the left eyeball, in millimetres.
 */
export function floorHumanChin(
  eye: AutoMovieVector3Tuple, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  skeleton: IHumanSkeletonLaw.IHead = humanHeadJointsOf(
    measures,
    head,
  ), points: IHumanHeadLandmarks = humanHeadLandmarksOf(
    measures,
    head,
    skeleton,
  ),
): IHumanChinFloor {
  const { eyes: { left: { centre } } } = skeleton;
  const fall: number = (head.submentalInclination ?? SUBMENTAL) * Math.PI / 180;
  const menton: AutoMovieVector3Tuple = [
    0,
    eye[1] + points.menton[1] - centre[1],
    eye[2] + points.menton[0] - centre[0],
  ];
  const way: AutoMovieVector3Tuple = [
    0,
    -AutoMovieGeometryMath.sin(fall),
    -AutoMovieGeometryMath.cos(fall),
  ];
  const shortest: number = SHORTEST * (points.menton[0] - points.tragion[0]);
  return { menton, way, shortest, end: V.add(menton, V.scale(way, shortest)) };
}
/** Submental inclination in degrees where the person states none, as the contract declares it. */
const SUBMENTAL: number = 20;

/**
 * The floor under the chin runs back at least this share of the way from the
 * menton back to the tragion.
 *
 * ESTIMATE: a third of the 0.59 of women and men alike, 44 and 50 mm (Arnett 1999, without the
 * part before the menton) over 75.9 and 83.5 mm (Gordon et al. 1989). A throat farther ahead
 * leaves no chin before it.
 */
const SHORTEST: number = 0.2;
