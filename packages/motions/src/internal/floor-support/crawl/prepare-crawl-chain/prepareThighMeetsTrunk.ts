import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanColliderBound } from "../../../collider-placement/bounds/HumanColliderBound";
import {
  prepareHumanColliderPlacement,
} from "../../../collider-placement/prepareHumanColliderPlacement";
import { CRAWL_CHAIN_RESOLUTION } from "../CRAWL_CHAIN_RESOLUTION";
import { TRUNK } from "./TRUNK";

/**
 * The hip flexion, degrees from the upright posture, at which one thigh turned
 * forward about its hip joint meets the abdomen: the deepest its collider
 * reaches into the trunk's (`TRUNK`) is the skin's give
 * (`AutoMovieCoreFilmTolerance.SELF`), the depth the tangle audit
 * grades as contact. The thigh turns about the axis that carries the knee
 * toward the heading, the trunk held as it stands. Advance only through
 * certified clear angles. Keep the near side of a first unresolved interval
 * within the fold's angular resolution, even if full flexion is clear again.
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
      upright[AutoMovieCoreBoneIndex[`${side}UpperLeg`]]!.worldPosition;
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.cross(
        AutoMovieCoreVector3.subtract(
          upright[AutoMovieCoreBoneIndex[`${side}LowerLeg`]]!.worldPosition,
          hip,
        ),
        forward,
      ),
    );
    // The turn of the thigh about its fixed axis, by the flexion.
    const turned: (flexion: number) => IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareAxisAngle(axis);
    const segments = thigh.map((segment) => ({
      pose: segment.pose,
      offset: AutoMovieCoreVector3.subtract(segment.pose.position, hip),
      pairs: segment.shapes.flatMap((shape) => {
        const bound = HumanColliderBound(shape);
        const centre = AutoMovieCoreVector3.add(
          shape.transform.position,
          AutoMovieCoreQuaternion.rotateVector(
            shape.transform.rotation,
            bound.centre,
          ),
        );
        const arm = AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.subtract(segment.pose.position, hip),
          AutoMovieCoreQuaternion.rotateVector(segment.pose.rotation, centre),
        );
        const radius = AutoMovieCoreVector3.length(AutoMovieCoreVector3.cross(axis, arm)) + bound.radius;
        return trunk.flatMap((other) =>
          other.shapes.map((against) => ({
            speed: radius * Math.PI / 180,
            pose: other.pose,
            contact: AutoMovieCorePhysics.prepareShapePairContact(
              shape,
              against,
            ),
          })),
        );
      }),
    }));
    // FCL ae86ecde, ShapeConservativeAdvancementTraversalNode::leafTesting.
    // The trunk is stationary, so only the moving shape's radius contributes.
    function advance(flexion: number): number {
      const turn: IAutoMovieQuaternion = turned(flexion);
      let safe: number = Infinity;
      for (const segment of segments) {
        const pose: IAutoMovieRigidTransform = {
          ...segment.pose,
          position: AutoMovieCoreVector3.add(
            hip,
            AutoMovieCoreQuaternion.rotateVector(turn, segment.offset),
          ),
          rotation: AutoMovieCoreQuaternion.multiply(
            turn,
            segment.pose.rotation,
          ),
        };
        for (const pair of segment.pairs) {
          const gap: number = pair.contact(pose, pair.pose).distance +
            AutoMovieCoreFilmTolerance.SELF;
          if (!(gap > 0)) return 0;
          safe = Math.min(safe, gap / pair.speed);
        }
      }
      return safe;
    }
    return (range: number): number => {
      let angle: number = 0;
      let step: number = advance(angle);
      while (angle < range) {
        if (step >= range - angle) return range;
        const next: number = Math.min(
          range,
          angle + Math.max(step, CRAWL_CHAIN_RESOLUTION),
        );
        if (next <= angle) return angle;
        const back: number = advance(next);
        // The two clear neighbourhoods must meet. A positive reading
        // at the far side alone cannot rule out a thinner obstacle.
        if (next - angle > step + back) return angle;
        angle = next;
        step = back;
      }
      return angle;
    };
  };
}
