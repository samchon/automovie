import { AutoMovieEngineVector3, AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, IAutoMovieVector3, IAutoMovieResolvedBones, IAutoMovieMotionHumanColliders } from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { preparePoseBones } from "../preparePoseBones";
import { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";

import { SETTLED } from "./SETTLED";
import { REACHING } from "./REACHING";
import { STEPS } from "./STEPS";

/**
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
