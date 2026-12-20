import {
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { DigitColliderGap } from "./DigitColliderGap";
import { ROUND_OFF } from "./ROUND_OFF";

const preparePhysicalShapeDistanceRead = AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const addScaled = AutoMovieGeometryVector3.addScaled;
const dot = AutoMovieGeometryVector3.dot;
const prepareLerp = AutoMovieGeometryVector3.prepareLerp;

/** Prepare a collider's signed gap to a phalanx, its shape and rest overlap
 * first, then its frame, then the phalanx's bone and radius. A measured root
 * overlap still requires each capsule beyond its neutral footprint to clear the
 * entire other capsule. The segment endpoints depend linearly on the sample's
 * full segment, so the curl's bound on distance change holds for the suffix,
 * too.
 */
export function prepareCurlColliderGap(
  shape: IAutoMovieCurlChainUntilContact.ICollider["shape"],
  restOverlap: IAutoMovieCurlChainUntilContact.ICollider["restOverlap"],
): (
  frame: IAutoMovieCurlChainUntilContact.ICollider["frame"],
) => (bone: AutoMovieHumanoidBone, radius: number) => DigitColliderGap {
  if (restOverlap === undefined || shape.kind !== "capsule")
    return (
      frame: IAutoMovieCurlChainUntilContact.ICollider["frame"],
    ): ((bone: AutoMovieHumanoidBone, radius: number) => DigitColliderGap) => {
    const distance: AutoMovieGeometryPhysics.SegmentDistance =
        preparePhysicalShapeDistanceRead(shape)(frame);
    return (_bone: AutoMovieHumanoidBone, radius: number): DigitColliderGap =>
        (from: IAutoMovieVector3, to: IAutoMovieVector3): number =>
          distance(from, to) - radius;
  };

  const axis: IAutoMovieVector3 = rotateVector(shape.transform.rotation, {
    x: 0,
    y: 1,
    z: 0,
  });
  const away: number = Math.sign(dot(shape.transform.position, axis));
  const shortened:
    | IAutoMovieCurlChainUntilContact.ICollider["shape"]
    | undefined =
    restOverlap.colliderShare >= 1
      ? undefined
      : {
          ...shape,
          halfLength: (1 - restOverlap.colliderShare) * shape.halfLength,
          transform: {
            ...shape.transform,
            position: addScaled(
              shape.transform.position,
              axis,
              away * restOverlap.colliderShare * shape.halfLength,
            ),
          },
        };
  return (
    frame: IAutoMovieCurlChainUntilContact.ICollider["frame"],
  ): ((bone: AutoMovieHumanoidBone, radius: number) => DigitColliderGap) => {
    const distance: AutoMovieGeometryPhysics.SegmentDistance =
      preparePhysicalShapeDistanceRead(shape)(frame);
    const after: AutoMovieGeometryPhysics.SegmentDistance | undefined =
      shortened === undefined
        ? undefined
        : preparePhysicalShapeDistanceRead(shortened)(frame);
    return (bone: AutoMovieHumanoidBone, radius: number): DigitColliderGap => {
      if (bone !== restOverlap.bone)
        return (from: IAutoMovieVector3, to: IAutoMovieVector3): number =>
          distance(from, to) - radius;
      return (from: IAutoMovieVector3, to: IAutoMovieVector3): number => {
        const exact: number = distance(from, to) - radius;
        const suffix: number =
          restOverlap.chainShare >= 1
            ? Infinity
            : distance(
                prepareLerp(
                  from,
                  to,
                )(restOverlap.chainShare),
                to,
              ) - radius;
        return (
          Math.min(
            exact + restOverlap.depth,
            suffix,
            after === undefined ? Infinity : after(from, to) - radius,
          ) + ROUND_OFF
        );
      };
    };
  };
}
