import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieSecondaryChainCapsule,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ProjectSecondaryCollider } from "./ProjectSecondaryCollider";
import { RESOLUTION } from "./RESOLUTION";
import { perpendicular } from "./perpendicular";
import { prepareNearest } from "./prepareNearest";

const bracketedBisection = AutoMovieGeometryMath.bracketedBisection;
const RAD2DEG = AutoMovieGeometryRotationOperations.RAD2DEG;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const addScaled = AutoMovieGeometryVector3.addScaled;
const cross = AutoMovieGeometryVector3.cross;
const distance = AutoMovieGeometryVector3.distance;
const dot = AutoMovieGeometryVector3.dot;
const magnitude = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * The tip turned out of a capsule on the arc toward the length sphere's point
 * straight away from the capsule's axis.
 */
export function prepareCapsule({
  from,
  to,
  radius: colliderRadius,
}: IAutoMovieSecondaryChainCapsule): ProjectSecondaryCollider {
  const direction: IAutoMovieVector3 = subtract(to, from);
  const nearest: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    prepareNearest(from, direction);
  const sideways: IAutoMovieVector3 = perpendicular(direction);
  return (radius, base, length, tip) => {
    const reach: number = colliderRadius + radius;
    const depth = (point: IAutoMovieVector3): number =>
      distance(point, nearest(point)) - reach;
    const inside: number = depth(tip);
    if (inside >= 0) return tip;
    const outward: IAutoMovieVector3 = subtract(base, nearest(base));
    const away: IAutoMovieVector3 =
      magnitude(outward) === 0 ? sideways : normalize(outward);
    const escape: IAutoMovieVector3 = addScaled(base, away, length);
    const outside: number = depth(escape);
    if (outside < 0) return outside > inside ? escape : tip;

    const start: IAutoMovieVector3 = normalize(subtract(tip, base));
    const turn: IAutoMovieVector3 = cross(start, away);
    const sine: number = magnitude(turn);
    const degrees: number =
      Math.atan2(sine, dot(start, away)) *
      RAD2DEG;
    // An exactly opposite start turns about any axis normal to it.
    const axis: IAutoMovieVector3 = sine === 0 ? perpendicular(away) : turn;
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      prepareAxisAngle(axis);
    const point = (ratio: number): IAutoMovieVector3 =>
      addScaled(base, rotateVector(about(ratio * degrees), start), length);
    // Halving keeps the clear end; a false-position root search returns its last
    // evaluation, which may lie on the penetrating side.
    return point(
      bracketedBisection(
        (ratio: number): boolean => !(depth(point(ratio)) >= 0),
        0,
        1,
        RESOLUTION,
      ),
    );
  };
}
