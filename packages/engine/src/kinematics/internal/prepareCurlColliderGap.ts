import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/* Prepare a collider's signed gap to a phalanx, its shape and rest overlap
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
) => (bone: AutoMovieHumanoidBone, radius: number) => prepareCurlColliderGap.Gap {
  if (restOverlap === undefined || shape.kind !== "capsule")
    return (
      frame: IAutoMovieCurlChainUntilContact.ICollider["frame"],
    ): ((bone: AutoMovieHumanoidBone, radius: number) => prepareCurlColliderGap.Gap) => {
    const distance: AutoMovieEnginePhysics.ISegmentDistance =
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(
          frame,
        );
    return (_bone: AutoMovieHumanoidBone, radius: number): prepareCurlColliderGap.Gap =>
        (from: IAutoMovieVector3, to: IAutoMovieVector3): number =>
          distance(from, to) - radius;
  };

  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    shape.transform.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const away: number = Math.sign(
    AutoMovieEngineVector3.dot(shape.transform.position, axis),
  );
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
            position: AutoMovieEngineVector3.addScaled(
              shape.transform.position,
              axis,
              away * restOverlap.colliderShare * shape.halfLength,
            ),
          },
        };
  return (
    frame: IAutoMovieCurlChainUntilContact.ICollider["frame"],
  ): ((bone: AutoMovieHumanoidBone, radius: number) => prepareCurlColliderGap.Gap) => {
    const distance: AutoMovieEnginePhysics.ISegmentDistance =
      AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(frame);
    const after: AutoMovieEnginePhysics.ISegmentDistance | undefined =
      shortened === undefined
        ? undefined
        : AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shortened)(
            frame,
          );
    return (bone: AutoMovieHumanoidBone, radius: number): prepareCurlColliderGap.Gap => {
      if (bone !== restOverlap.bone)
        return (from: IAutoMovieVector3, to: IAutoMovieVector3): number =>
          distance(from, to) - radius;
      return (from: IAutoMovieVector3, to: IAutoMovieVector3): number => {
        const exact: number = distance(from, to) - radius;
        const suffix: number =
          restOverlap.chainShare >= 1
            ? Infinity
            : distance(
                AutoMovieEngineVector3.prepareLerp(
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

/* Neutral contact remains admissible across equivalent rigid frames. */
const ROUND_OFF: number = 1e-9;

export namespace prepareCurlColliderGap {
  /* The gap to one phalanx between its ends. */
  export type Gap = (from: IAutoMovieVector3, to: IAutoMovieVector3) => number;
}
