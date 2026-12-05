import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture, AutoMovieHumanoidRegion, IAutoMovieVector3 } from "@automovie/interface";
import { prepareHumanTrunkRegion } from "../../trunk-pose/prepareHumanTrunkRegion";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { INeck as ILieTogetherNeckNeck } from "./INeck";
import { prepareApply as lieTogetherNeckPrepareApply } from "./prepareApply";
import type { INearest } from "./INearest";
import { NONE as LIE_TOGETHER_NECK_NONE } from "./NONE";
import { NEAR } from "./NEAR";

/*
 * The neck's lift of a cheek onto a partner's chest, lying with the head on the
 * chest: the neck's side bend and flexion, solved on a coarse grid refined by
 * degrees, a miss over `NEAR` refused, and added over a posture's own at a
 * share.
 */

/**
 * The neck's side bend and flexion that bring a head region nearest a point,
 * or the refusal.
 * Parameter body: The body.
 * Parameter posture: The posture the neck bends from.
 * Parameter own: The head region.
 * Parameter target: The point, world metres.
 * Returns: The lift.
 * When the nearest lift misses the point by more than
 * `NEAR`.
 */
export function lift(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  own: AutoMovieHumanoidRegion,
  target: IAutoMovieVector3,
): ILieTogetherNeckNeck {
  const region = prepareHumanTrunkRegion({ body, region: own });
  function miss(n: ILieTogetherNeckNeck): number {
    return AutoMovieEngineVector3.distance(
      region(lieTogetherNeckPrepareApply(n)(posture, 1)).point,
      target,
    );
  }
  // The candidate nearest the point, a first candidate kept over any later
  // one as near.
  function nearest(
    candidates: readonly ILieTogetherNeckNeck[],
    held: INearest,
  ): INearest {
    let best: INearest = held;
    for (const n of candidates) {
      const m: number = miss(n);
      if (m < best.miss) best = { n, miss: m };
    }
    return best;
  }
  const coarseGrid: ILieTogetherNeckNeck[] = [];
  for (let flexion: number = -30; flexion <= 45; flexion += 5)
    for (let tilt: number = -40; tilt <= 40; tilt += 4)
      coarseGrid.push({ flexion, tilt });
  const coarse: INearest = nearest(coarseGrid, {
    n: LIE_TOGETHER_NECK_NONE,
    miss: miss(LIE_TOGETHER_NECK_NONE),
  });
  const fineGrid: ILieTogetherNeckNeck[] = [];
  for (
    let flexion: number = Math.max(-30, coarse.n.flexion - 4);
    flexion <= Math.min(45, coarse.n.flexion + 4);
    ++flexion
  )
    for (
      let tilt: number = Math.max(-40, coarse.n.tilt - 3);
      tilt <= Math.min(40, coarse.n.tilt + 3);
      ++tilt
    )
      fineGrid.push({ flexion, tilt });
  const found: INearest = nearest(fineGrid, coarse);
  if (found.miss > NEAR)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "way",
      value: "chest",
      feasible: { kind: "range", minimum: null, maximum: NEAR, unit: "m" },
      reason: `the ${own} stays ${(found.miss * 1000).toFixed(0)} mm from the partner's chest with the neck flexed ${found.n.flexion} and bent ${found.n.tilt} degrees`,
      fix: "lie nearer the partner's chest, or spoon instead",
    });
  return found.n;
}
