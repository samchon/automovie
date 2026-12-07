import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanColliderPlacement,
} from "../../../collider-placement/prepareHumanColliderPlacement";
import { CRAWL_CHAIN_RESOLUTION } from "../CRAWL_CHAIN_RESOLUTION";
import { TRUNK } from "./TRUNK";

/**
 * The hip flexion, degrees from the upright posture, at which one thigh turned
 * forward about its hip joint meets the abdomen: the deepest its collider
 * reaches into the trunk's (`TRUNK`) is the skin's give
 * (`AutoMovieEngineFilmTolerance.SELF`), the depth the tangle audit
 * grades as contact. The thigh turns about the axis that carries the knee
 * toward the heading, the trunk held as it stands; found by bisection to
 * `crawlChain.RESOLUTION`, the side within the give kept. The hip's range when
 * the thigh reaches it first.
 * Parameter body: The body.
 * Parameter upright: The upright posture's bones, the trunk's and the legs'.
 * Parameter forward: The heading's unit vector.
 * Returns: A reader of the degrees from a thigh's side and the hip's flexion
 * range, degrees.
 */
export function prepareThighMeetsTrunk(
  body: IAutoMovieMotionHumanBody,
  upright: IAutoMovieResolvedBones,
  forward: IAutoMovieVector3,
): (side: AutoMovieHumanSide) => (range: number) => number {
  const placed: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    prepareHumanColliderPlacement(body)(upright);
  const trunk: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
    placed.filter((segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
      TRUNK.includes(segment.bone),
    );
  return (side: AutoMovieHumanSide): ((range: number) => number) => {
    const thigh: readonly IAutoMovieMotionHumanColliders.IPlaced[] =
      placed.filter(
        (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          segment.bone === `${side}UpperLeg`,
      );
    const hip: IAutoMovieVector3 =
      upright[AutoMovieEngineBoneIndex[`${side}UpperLeg`]]!.worldPosition;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(
        AutoMovieEngineVector3.subtract(
          upright[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
          hip,
        ),
        forward,
      ),
    );
    // The turn of the thigh about its fixed axis, by the flexion.
    const turned: (flexion: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    const segments = thigh.map((segment) => ({
      pose: segment.pose,
      offset: AutoMovieEngineVector3.subtract(segment.pose.position, hip),
      pairs: segment.shapes.flatMap((shape) =>
        trunk.flatMap((other) =>
          other.shapes.map((against) => ({
            pose: other.pose,
            contact: AutoMovieEnginePhysics.prepareShapePairContact(
              shape,
              against,
            ),
          })),
        ),
      ),
    }));
    // Whether the thigh flexed by `flexion` stays within the give.
    function within(flexion: number): boolean {
      const turn: IAutoMovieQuaternion = turned(flexion);
      for (const segment of segments) {
        const pose: IAutoMovieRigidTransform = {
          ...segment.pose,
          position: AutoMovieEngineVector3.add(
            hip,
            AutoMovieEngineQuaternion.rotateVector(turn, segment.offset),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            turn,
            segment.pose.rotation,
          ),
        };
        for (const pair of segment.pairs)
          if (
            pair.contact(pose, pair.pose).distance <
            -AutoMovieEngineFilmTolerance.SELF
          )
            return false;
      }
      return true;
    }
    return (range: number): number => {
      if (within(range)) return range;
      return AutoMovieEngineMath.bracketedBisection(
        within,
        0,
        range,
        CRAWL_CHAIN_RESOLUTION,
        "lower",
      );
    };
  };
}
