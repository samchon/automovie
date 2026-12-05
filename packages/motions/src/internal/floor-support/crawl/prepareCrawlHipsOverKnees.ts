import type { IAutoMovieVector3, AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

/**
 * Prepare the hips over two knees: each hip joint a thigh from its knee, at
 * its place along the heading from a level point, so their middle is the
 * pelvis's height and their difference its turn about the spine's axis.
 * Parameter thigh: The thigh's length, metres.
 * Parameter forward: The heading's unit vector.
 * Parameter ahead: How far each hip joint lies before the level point, metres
 * along the heading.
 * Parameter separation: The hip joints' distance, metres.
 * Returns: A reader of the hips' middle, world metres, and the pelvis's turn,
 * degrees, positive lifting the left hip, from the level point (the hips'
 * middle on the floor, world metres), each knee joint (world metres) and the
 * trunk's pitch, degrees.
 */
export function prepareCrawlHipsOverKnees(
  thigh: number,
  forward: IAutoMovieVector3,
  ahead: Record<AutoMovieHumanSide, number>,
  separation: number,
): (
  level: IAutoMovieVector3,
  knees: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  pitch: number,
) => IOverResult {
  return (
    level: IAutoMovieVector3,
    knees: Record<AutoMovieHumanSide, IAutoMovieVector3>,
    pitch: number,
  ): IOverResult => {
    function height(side: AutoMovieHumanSide): number {
      const along: number =
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(knees[side], level),
          forward,
        ) - ahead[side];
      return (
        knees[side].y + Math.sqrt(Math.max(0, thigh * thigh - along * along))
      );
    }
    const left: number = height("left");
    const right: number = height("right");
    const reach: number = separation * Math.sin((pitch * Math.PI) / 180);
    return {
      point: { ...level, y: (left + right) / 2 },
      hike:
        reach === 0
          ? 0
          : (Math.asin(Math.max(-1, Math.min(1, (left - right) / reach))) *
              180) /
            Math.PI,
    };
  };
}

/**
 * The record of `IOverResult`'s site.
 */
type IOverResult = { point: IAutoMovieVector3; hike: number };
