import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanColliderPlacement } from "../../internal/collider-placement/prepareHumanColliderPlacement";
import { prepareHumanCollidersCast } from "../../internal/collider-distance/prepareHumanCollidersCast";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * How far a lying body slides toward a partner across the support before it
 * meets them, and what of the partner lies beneath a point.
 */
export namespace lieTogetherReach {
  /*
   * The slide toward a partner along a horizontal offset, stopped where any
   * part of the body but its head and neck first comes `rest` off the partner.
   * The body's colliders are placed once and translated rigidly along the
   * slide, whose speed bounds the closing speed of every pair, so each step may
   * advance by the whole gap left without passing into the partner:
   * conservative advancement (Mirtich, "Impulse-based Dynamic Simulation of
   * Rigid Body Systems", 1996, ch. 3), exact for a pure translation.
   * Parameter body: The lying body.
   * Parameter posture: Its posture as it settles.
   * Parameter offset: The full horizontal slide, world metres.
   * Parameter partner: The partner's body.
   * Parameter bones: The partner's bones.
   * Parameter rest: The gap kept, metres.
   * Returns: The slide, a share of the offset.
   */
  export function slide(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    offset: IAutoMovieVector3,
    partner: IAutoMovieMotionHumanBody,
    bones: IAutoMovieResolvedBones,
    rest: number,
  ): IAutoMovieVector3 {
    const full: number = AutoMovieEngineVector3.length(offset);
    if (full < SETTLED) return offset;
    const way: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      offset,
      1 / full,
    );
    const mine: IAutoMovieMotionHumanColliders.IPlaced[] =
      prepareHumanColliderPlacement(body)(
        preparePoseBones(body)(prepareResolveHumanPosture(body)(posture).pose),
      ).filter(
        (segment: IAutoMovieMotionHumanColliders.IPlaced): boolean =>
          !REACHING.includes(segment.bone),
      );
    const yours: IAutoMovieMotionHumanColliders.IPlaced[] =
      prepareHumanColliderPlacement(partner)(bones);
    const pairs = mine.map((m) => ({
      pose: m.pose,
      distances: yours.flatMap((y) =>
        m.shapes.flatMap((a) =>
          y.shapes.map((b) => {
            const distance = AutoMovieEnginePhysics.preparePhysicalShapePairDistance(
              a,
              b,
            );
            return (pose: IAutoMovieMotionHumanColliders.IPlaced["pose"]): number =>
              distance(pose, y.pose);
          }),
        ),
      ),
    }));
    function gap(along: number): number {
      let least: number = Infinity;
      for (const trial of pairs) {
        const pose: IAutoMovieMotionHumanColliders.IPlaced["pose"] = {
          ...trial.pose,
          position: AutoMovieEngineVector3.addScaled(
            trial.pose.position,
            way,
            along,
          ),
        };
        for (const distance of trial.distances)
          least = Math.min(least, distance(pose));
      }
      return least;
    }
    let s: number = 0;
    for (let step: number = 0; step < STEPS && s < full; ++step) {
      const left: number = gap(s) - rest;
      if (left < SETTLED) break;
      s = Math.min(full, s + left);
    }
    return AutoMovieEngineVector3.scale(way, s);
  }

  /*
   * The partner's surface straight beneath a point: the first of their
   * colliders a ray down from above them meets.
   * Parameter partner: The partner's body.
   * Parameter bones: The partner's bones.
   * Parameter point: The point, world metres.
   * Returns: The hit, or undefined where nothing of the partner lies beneath.
   */
  export function prepareBeneath(
    partner: IAutoMovieMotionHumanBody,
    bones: IAutoMovieResolvedBones,
  ): (point: IAutoMovieVector3) => IAutoMovieMotionHumanColliders.IHit | undefined {
    const cast = prepareHumanCollidersCast(partner)(bones);
    const depth: number = partner.measure.chestDepth;
    return (point: IAutoMovieVector3) => {
      const above: number = point.y + depth;
      return cast({ ...point, y: above }, { x: 0, y: -1, z: 0 }, above + depth);
    };
  }
}

/*
 * The bones that reach on past the slide's stop, the head laid on the partner
 * by the neck (`lieTogetherNeck`).
 */
const REACHING: readonly AutoMovieHumanoidBone[] = ["neck", "head"];

/*
 * The slide's convergence, metres: under a tenth of a millimetre of gap left.
 */
const SETTLED: number = 1e-4;

/*
 * The most advancement steps the slide takes; each closes the whole gap left,
 * so it converges well within them.
 */
const STEPS: number = 32;
