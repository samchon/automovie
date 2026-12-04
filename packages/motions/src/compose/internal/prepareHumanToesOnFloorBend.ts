import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootPitch } from "../../posture/internal/humanFootPitch";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { HUMAN_TOES_ON_FLOOR_TOUCH } from "./HUMAN_TOES_ON_FLOOR_TOUCH";

/*
 * How far a foot risen on its ball bends its toes back: by the heel's lift
 * about the toes' joint, in full once the ball is down, fading out over
 * `TOUCH` above the support on a smoothstep, so a foot leaving or reaching
 * the support bends them continuously; and above it, at least as far as keeps
 * the toes' tip from passing under the support.
 * Parameter body: The body.
 * Parameter side: The foot.
 * Returns: The reader of the toes' extension, degrees, at least 0, from the
 * foot's placement, its pitch read for the heel's lift, and the support's
 * height under the ball, world metres.
 */
export function prepareHumanToesOnFloorBend(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (at: IAutoMovieMotionHumanFoot.IPlacement, floor: number) => number {
  const ballOf: (at: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3 =
    prepareHumanFootPoint(body, side, "ball")();
  const toeOf: (at: IAutoMovieMotionHumanFoot.IPlacement) => IAutoMovieVector3 =
    prepareHumanFootPoint(body, side, "toe")();
  return (at: IAutoMovieMotionHumanFoot.IPlacement, floor: number): number => {
    const lift: number = -humanFootPitch(at.rotation);
    const ball: IAutoMovieVector3 = ballOf(at);
    const near: number = Math.max(
      0,
      Math.min(1, 1 - (ball.y - floor) / HUMAN_TOES_ON_FLOOR_TOUCH),
    );
    const faded: number = Math.max(0, lift) * near * near * (3 - 2 * near);
    // Above the support the toes still bend at their joint as far as keeps
    // their tip on it: a foot pitched toes down nearing the floor (a risen
    // foot landing, a heel lifted in the air) would otherwise put the tips
    // under the support before the ball is down. The toes turn about the
    // ball, so the tip's angle below it may be no more than the one that
    // reaches down to the support (closed form, by the arcsine).
    const toe: IAutoMovieVector3 = toeOf(at);
    const length: number = AutoMovieEngineVector3.distance(ball, toe);
    if (length <= 1e-9) return faded;
    return Math.max(
      faded,
      down(ball.y - toe.y, length) - down(ball.y - floor, length),
    );
  };
}

/*
 * The angle below the level, degrees, at which a length drops by a height.
 */
function down(drop: number, length: number): number {
  return (Math.asin(Math.max(-1, Math.min(1, drop / length))) * 180) / Math.PI;
}
