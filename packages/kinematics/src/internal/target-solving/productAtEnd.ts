import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { keptFrames } from "../frame-moving/keptFrames";
import { placeFramesIn } from "../frame-moving/placeFramesIn";
import { readPose } from "../frame-moving/readPose";
import { relationsRead } from "../frame-moving/relationsRead";
import { relativeTo } from "../frame-moving/relativeTo";
import { bodiesRead } from "../frame-owners/bodiesRead";
import type { ITimed } from "../leg-solving/ITimed";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { addWarnings } from "../staged-answers/addWarnings";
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
  let product: number = 0;
  const warnings: StagedFinding[] = [];
  const keep = (
    answer: { readonly warnings?: readonly StagedFinding[] },
  ): void => {
    for (const warning of answer.warnings ?? []) warnings.push(warning);
  };
  for (const number of statements) {
    const speed: number = speedAsked(timed, number, second) ?? 0;
    const { statement, frames } = staging.statements[number]!;
    if (speed === 0) continue;
    // A path names its own frame first and then the one in which it is stated.
    const pair = statement.type === "path"
      ? [frames[1]!, frames[0]!]
      : [frames[0]!, frames[1]!];
    const bodies: readonly number[] = pair.flatMap((frame) =>
      bodiesRead(staging, frame),
    );
    const read: Parameters<typeof keptFrames>[4] = (at, side) =>
      readPose({ passes, staging, pieces, bodies, second: at, side });
    const poseAt: typeof read = (at, side) => (at === second
      ? { success: true, value: knot.pose }
      : read(at, side));
    const kept: ReturnType<typeof keptFrames> = keptFrames(
      timed,
      pair,
      second,
      "left",
      poseAt,
    );
    if (!kept.success) return addWarnings<number>(kept, [{ warnings }]);
    keep(kept);
    const begun: ReturnType<typeof keptFrames> = keptFrames(
      timed,
      pair,
      begin,
      "right",
      poseAt,
    );
    if (!begun.success) return addWarnings<number>(begun, [{ warnings }]);
    keep(begun);
    const placeIn = (
      at: number,
      pose: IAutoMovieResolvedPose,
      there: typeof kept.value,
    ): IAutoMovieStagingResult<IAutoMovieVector3> => {
      const placed: ReturnType<typeof placeFramesIn> = placeFramesIn({
        passes,
        staging,
        pose,
        frames: pair,
        relations: relationsRead(staging, schedule.seconds, pair, at),
        kept: there,
      });
      if (!placed.success) return placed;
      return {
        success: true,
        ...(placed.warnings && { warnings: placed.warnings }),
        value: relativeTo(placed.value[0]!.at, placed.value[1]!.at).position,
      };
    };
    const before: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read(
      begin,
      "right",
    );
    if (!before.success) return addWarnings<number>(before, [{ warnings }]);
    keep(before);
    // The first entry of a frame counts. One that nobody reads at the begin stands there as at the end.
    const from: IAutoMovieStagingResult<IAutoMovieVector3> = placeIn(
      begin,
      before.value,
      [...begun.value, ...kept.value],
    );
    if (!from.success) return addWarnings<number>(from, [{ warnings }]);
    keep(from);
    const to: IAutoMovieStagingResult<IAutoMovieVector3> = placeIn(
      second,
      knot.pose,
      kept.value,
    );
    if (!to.success) return addWarnings<number>(to, [{ warnings }]);
    keep(to);
    const way: number = wayTo(statement, from.value, to.value);
    product =
      Math.max(product, way * EASED_PRODUCT <= speed * (second - begin) ? EASED_PRODUCT : (speed * (second - begin)) / way);
  }
  return {
    success: true,
    value: product,
    ...(warnings.length && { warnings }),
  };
}

/** Metres that the stated speed counts: those of the end, or those by which the distance has changed whose rate is stated. */
function wayTo(
  statement: IAutoMovieResolvedStatement["statement"],
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): number {
  const { length, subtract, dot } = AutoMovieGeometryVector3;
  if (statement.type !== "goal" || statement.aim.type !== "measure" || statement.aim.measure.type !== "rate" ||
    statement.aim.measure.of.type !== "distance") return length(subtract(to, from));
  const { along } = statement.aim.measure.of;
  return Math.abs(
    along === undefined
      ? length(to) - length(from)
      : dot(along, subtract(to, from)),
  );
}
