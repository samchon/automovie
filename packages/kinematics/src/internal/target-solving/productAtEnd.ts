import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { keptFrames } from "../frame-moving/keptFrames";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { relationsRead } from "../frame-moving/relationsRead";
import { relativeTo } from "../frame-moving/relativeTo";
import type { ITimed } from "../leg-solving/ITimed";
import { EASED_PRODUCT } from "./EASED_PRODUCT";
import type { IPosedTarget } from "./IPosedTarget";
import { speedAsked } from "./speedAsked";

/**
 * Tell how fast the end of a target arrives for its way and its time.
 *
 * It is the asked speed times the seconds over the way that the end has made since the begin,
 * so it is 1 for an even movement. A freedom that keeps to its own way in the common time has
 * the same product, which is where the solve of the rates starts. It is 0 when no statement
 * asks for the speed of a place.
 *
 * @param begin The second at which the movement sets off.
 */
export function productAtEnd(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { second, statements, knot }: IPosedTarget,
  begin: number,
): IAutoMovieStagingResult<number> {
  const { passes, staging, schedule } = timed;
  const before: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
    passes,
    staging,
    pieces,
    bodies: staging.bodies.keys(),
    second: begin,
    side: "right",
  });
  if (!before.success) return before;
  let product: number = 0;
  for (const number of statements) {
    const speed: number = speedAsked(timed, number, second) ?? 0;
    const { statement, frames } = staging.statements[number]!;
    if (speed === 0) continue;
    // A path names its own frame first and then the one in which it is stated.
    const pair = statement.type === "path"
      ? [frames[1]!, frames[0]!]
      : [frames[0]!, frames[1]!];
    const poseAt: Parameters<typeof keptFrames>[4] = (at, side) =>
      at === second
        ? { success: true, value: knot.pose }
        : readPose({
            passes,
            staging,
            pieces,
            bodies: staging.bodies.keys(),
            second: at,
            side,
          });
    const kept: ReturnType<typeof keptFrames> = keptFrames(
      timed,
      pair,
      second,
      "left",
      poseAt,
    );
    if (!kept.success) return kept;
    const begun: ReturnType<typeof keptFrames> = keptFrames(
      timed,
      pair,
      begin,
      "right",
      poseAt,
    );
    if (!begun.success) return begun;
    const placeIn = (
      pose: IAutoMovieResolvedPose,
      there: typeof kept.value,
    ): IAutoMovieStagingResult<IAutoMovieVector3> => {
      const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
        passes,
        staging,
        pose,
        frames: pair,
        relations: relationsRead(staging, schedule.seconds, pair, second),
        kept: there,
      });
      if (!placed.success) return placed;
      return {
        success: true,
        value: relativeTo(placed.value[0]!.at, placed.value[1]!.at).position,
      };
    };
    // The first entry of a frame counts. One that nobody reads at the begin stands there as at the end.
    const from: IAutoMovieStagingResult<IAutoMovieVector3> = placeIn(
      before.value,
      [...begun.value, ...kept.value],
    );
    if (!from.success) return from;
    const to: IAutoMovieStagingResult<IAutoMovieVector3> = placeIn(
      knot.pose,
      kept.value,
    );
    if (!to.success) return to;
    const way: number = AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.subtract(to.value, from.value),
    );
    product =
      Math.max(product, way * EASED_PRODUCT <= speed * (second - begin) ? EASED_PRODUCT : (speed * (second - begin)) / way);
  }
  return { success: true, value: product };
}
