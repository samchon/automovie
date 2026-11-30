import type {
  AutoMovieHumanoidBone,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/* Prepare a collider's signed gap to a phalanx. A measured root overlap still
 * requires each capsule beyond its neutral footprint to clear the entire
 * other capsule. The segment endpoints depend linearly on the sample's full
 * segment, so the curl's bound on distance change holds for the suffix, too.
 */
export function curlColliderGap(
  collider: IAutoMovieCurlChainUntilContact.ICollider,
): Gap {
  const { frame, shape, restOverlap } = collider;
  const distance: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
  > = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(frame, shape);
  if (restOverlap === undefined || shape.kind !== "capsule")
    return (_bone, from, to, radius): number => distance(from, to) - radius;

  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    shape.transform.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const away: number = Math.sign(
    AutoMovieEngineVector3.dot(shape.transform.position, axis),
  );
  const after:
    | ReturnType<
        typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
      >
    | undefined =
    restOverlap.colliderShare >= 1
      ? undefined
      : AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(frame, {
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
        });
  return (bone, from, to, radius): number => {
    const exact: number = distance(from, to) - radius;
    if (bone !== restOverlap.bone) return exact;
    const suffix: number =
      restOverlap.chainShare >= 1
        ? Infinity
        : distance(
            AutoMovieEngineVector3.lerp(from, to, restOverlap.chainShare),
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
}

/* Neutral contact remains admissible across equivalent rigid frames. */
const ROUND_OFF: number = 1e-9;

type Gap = (
  bone: AutoMovieHumanoidBone,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  radius: number,
) => number;
