import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGestureStroke,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/**
 * Measure the farthest entry-to-stroke hand transport while sharing the fixed
 * action-entry pose's FK, posed once. Named and varied stroke probes still
 * evaluate every actual goal.
 * Parameter body: The unchanged body supplying actual hand-surface metadata.
 * Parameter entry: The fixed canonical pose at the action's exact entry event.
 * Parameter sides: The hands moved by this gesture.
 * Returns: A reader of actual stroke goals returning farthest travel in metres,
 * using the original relaxed reference hand shape.
 */
export function prepareGestureTransport(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMoviePose,
  sides: readonly AutoMovieHumanSide[],
): (
  stroke: (
    side: AutoMovieHumanSide,
  ) => IAutoMovieMotionHumanGestureStroke.IHand,
) => number {
  // No hand moves: no travel, and the entry is never posed.
  if (sides.length === 0) return (): number => 0;
  // The entry posed once. A stroke names the surface of its hand, so the frames
  // it reads are known only to the reader; every bone is posed here, and each
  // frame reads the bones it needs.
  const reference: IAutoMovieResolvedBones = preparePoseBones(body)(entry);
  return (
    stroke: (
      side: AutoMovieHumanSide,
    ) => IAutoMovieMotionHumanGestureStroke.IHand,
  ): number => {
    const goals: IPrepareGestureTransportGoalsResult[] = sides.map(
      (side: AutoMovieHumanSide): IPrepareGestureTransportGoalsResult => ({
        side,
        hand: stroke(side),
      }),
    );
    let farthest: number = 0;
    for (const { side, hand } of goals) {
      const from: IAutoMovieVector3 = humanHandPrepareFrame(
        body,
        side,
        hand.surface,
        "relaxed",
      )(reference).point;
      farthest = Math.max(
        farthest,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(hand.point, from),
        ),
      );
    }
    return farthest;
  };
}

/**
 * The record of `IPrepareGestureTransportGoalsResult`'s site.
 */
type IPrepareGestureTransportGoalsResult = {
  side: AutoMovieHumanSide;
  hand: IAutoMovieMotionHumanGestureStroke.IHand;
};
