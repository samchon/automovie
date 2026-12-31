import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanHeadIdentity,
} from "@automovie/interface";

import type { IHumanHeadLandmarks } from "../../head/IHumanHeadLandmarks";
import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import type { IHumanHeadMidline } from "../../head/head-landmarks/IHumanHeadMidline";
import { humanHeadJointsOf } from "../../head/head-joints/humanHeadJointsOf";
import { humanHeadLandmarksOf } from "../../head/head-landmarks/humanHeadLandmarksOf";
import { humanHeadMidlineOf } from "../../head/head-landmarks/humanHeadMidlineOf";
import type { IHumanChinFloor } from "./IHumanChinFloor";

/**
 * Lay the floor under the chin of one person. The trunk needs it before the head is drawn, for its
 * throat may not reach the chin.
 *
 * @param eye Middle of the left eyeball, in millimetres.
 * @param right Opposite joint when fitting a whole head. A single calibrated
 *   eye already supplied by the landmark fit needs no second correction.
 */
export function floorHumanChin(
  eye: AutoMovieVector3Tuple, measures: IAutoMovieHumanBodyMeasures, head: IAutoMovieHumanHeadIdentity,
  skeleton?: IHumanSkeletonLaw.IHead, points?: IHumanHeadLandmarks,
  right?: AutoMovieVector3Tuple,
): IHumanChinFloor {
  const midline: IHumanHeadMidline | undefined = !skeleton || !points
    ? humanHeadMidlineOf(measures, head)
    : undefined;
  const resolvedSkeleton: IHumanSkeletonLaw.IHead = skeleton ??
    humanHeadJointsOf(measures, head, midline);
  const resolvedPoints: IHumanHeadLandmarks = points ??
    humanHeadLandmarksOf(measures, head, resolvedSkeleton, midline);
  const { eyes: { left: { centre } } } = resolvedSkeleton;
  // Use the same datum as layHumanHead. Unequal axial lengths change
  // the depth of the pair even when the corneas are level.
  const level = right ? (eye[1] + right[1]) / 2 : eye[1];
  const ahead = right ? (eye[2] + right[2]) / 2 : eye[2];
  const depth = right ? (centre[0] + resolvedSkeleton.eyes.right.centre[0]) / 2 : centre[0];
  const fall: number = (head.submentalInclination ?? SUBMENTAL) * Math.PI / 180;
  const menton: AutoMovieVector3Tuple = [
    0,
    level + resolvedPoints.menton[1] - centre[1],
    ahead + resolvedPoints.menton[0] - depth,
  ];
  const way: AutoMovieVector3Tuple = [
    0,
    -AutoMovieGeometryMath.sin(fall),
    -AutoMovieGeometryMath.cos(fall),
  ];
  const shortest: number = SHORTEST * (resolvedPoints.menton[0] - resolvedPoints.tragion[0]);
  return { menton, way, shortest, end: AutoMovieGeometrySolidVector.add(menton, AutoMovieGeometrySolidVector.scale(way, shortest)) };
}
/**
 * Degrees by which the skin under the chin falls below the Frankfort plane where the person states none, as the contract declares it.
 *
 * The line from the subnasale over the gnathion turns into that skin by 105.1 degrees in men and 106.2 in women (Celebi et al. 2013,
 * the angle Sn-Gn-C). The lower face leans back by some 10 degrees over its height, so 5 are left below the level. It holds for adults
 * of usual build. Fullness under the chin is a measure of the person and is stated.
 */
const SUBMENTAL: number = 5;

/**
 * The floor under the chin runs back at least this share of the way from the
 * menton back to the tragion.
 *
 * ESTIMATE: a third of the 0.59 of women and men alike, 44 and 50 mm (Arnett 1999, without the
 * part before the menton) over 75.9 and 83.5 mm (Gordon et al. 1989). A throat farther ahead
 * leaves no chin before it.
 */
const SHORTEST: number = 0.2;
