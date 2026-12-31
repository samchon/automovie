import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkeletonLaw } from "../../head/IHumanSkeletonLaw";
import { HUMAN_LUMBAR_SHARE } from "./HUMAN_LUMBAR_SHARE";

/**
 * The spine from the middle of the hips to the neck's joint, as two arcs in the
 * median plane that meet with one tangent. The lower back turns backward by the
 * lordotic angle and the upper back forward by the kyphotic angle. Without both
 * angles it is the straight line.
 *
 * Derived: the shape follows from the two angles and the share of the lumbar part
 * alone, so it is laid once with the length 1 and then turned and stretched onto its
 * two ends. ESTIMATE: the bones turn by the angles that were read on the skin of the
 * back.
 *
 * @returns The point at a share of the length of the spine from the hips.
 */
export function humanSpineCurve(
  pelvis: AutoMovieVector3Tuple,
  neck: AutoMovieVector3Tuple,
  { lordotic, kyphotic }: IHumanSkeletonLaw.IInputs["spine"],
): (share: number) => AutoMovieVector3Tuple {
  const lower: number = -lordotic * Math.PI / 180;
  const upper: number = kyphotic * Math.PI / 180;
  const bend: IPlanePoint = arc(0, lower, HUMAN_LUMBAR_SHARE);
  function at(share: number): IPlanePoint {
    if (share <= HUMAN_LUMBAR_SHARE)
      return arc(0, lower * share / HUMAN_LUMBAR_SHARE, share);
    const rest: number = share - HUMAN_LUMBAR_SHARE;
    const [along, ahead] = arc(
      lower,
      upper * rest / (1 - HUMAN_LUMBAR_SHARE),
      rest,
    );
    return [bend[0] + along, bend[1] + ahead];
  }
  const [endAlong, endAhead]: IPlanePoint = at(1);
  const size: number = endAlong * endAlong + endAhead * endAhead;
  const way: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(neck, pelvis);
  // Forward across the way, as long as the way.
  const across: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.combine([[AutoMovieGeometrySolidVector.dot(way, way), FORWARD], [-AutoMovieGeometrySolidVector.dot(FORWARD, way), way]])) ?? [0, 0, 0],
    AutoMovieGeometrySolidVector.norm(way),
  );
  return (share) => {
    const [along, ahead]: IPlanePoint = at(share);
    return AutoMovieGeometrySolidVector.combine([
      [1, pelvis],
      [(along * endAlong + ahead * endAhead) / size, way],
      [(ahead * endAlong - along * endAhead) / size, across],
    ]);
  };
}

const FORWARD: AutoMovieVector3Tuple = [1, 0, 0];

/** Along the first direction of the spine and ahead of it. */
type IPlanePoint = readonly [along: number, ahead: number];

/** Way from the start of an arc to its end. */
function arc(from: number, turn: number, length: number): IPlanePoint {
  const half: number = turn / 2;
  const chord: number = half === 0
    ? length
    : length * AutoMovieGeometryMath.sin(half) / half;
  return [
    chord * AutoMovieGeometryMath.cos(from + half),
    chord * AutoMovieGeometryMath.sin(from + half),
  ];
}
