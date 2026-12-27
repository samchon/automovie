import type {
  AutoMovieStagingUnit,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { findRelation } from "./findRelation";
import { missingRelation } from "./missingRelation";
import { nameStatement } from "./nameStatement";
import { prepareTrack } from "./prepareTrack";
import { seeRound } from "./seeRound";
import { sourceOpen } from "./sourceOpen";
import { sourceRound } from "./sourceRound";
import { sourceWay } from "./sourceWay";

/**
 * How far the surfaces of a relation have slid on each other since it began, or how fast
 * they slide.
 *
 * Where the frames themselves meet, the way is that of the second frame's origin along the
 * plane of the first one, and so it is where two flat surfaces meet. A round surface may roll, so
 * `sourceRound` reads the speeds at the point of touch that follows from its shape.
 *
 * @param resolution Metres to which the whole way is asked.
 * @param shortest Seconds below which nothing is halved.
 */
export function sourceSlip(
  context: IMeasureContext,
  statement: number,
  order: 0 | 1,
  unit: AutoMovieStagingUnit,
  interval: IAutoMovieMotionInterval,
  resolution: number,
  shortest: number,
): IMeasureSource {
  const relation = findRelation(context, statement);
  if (!relation)
    return sourceOpen(unit, `relation ${nameStatement(context.staging.statements[statement]!.address)}`);
  const whole: IAutoMovieMotionInterval = {
    start: relation.interval.start,
    end: Math.min(relation.interval.end, interval.end),
  };
  const absent: Parameters<typeof sourceWay>[0]["absent"] = (second, side) =>
    missingRelation(relation, second, side);
  const { statement: declared } = context.staging.statements[statement]!;
  if (declared.type === "relation" && declared.meet === "surfaces") {
    const pair = seeRound(context, relation.a, relation.b);
    if (pair !== null && "type" in pair)
      return { unit, cuts: [], enclose: () => pair, read: () => pair };
    if (pair !== null)
      return sourceRound(context, pair, absent, "length", order, unit, whole, resolution, shortest);
  }
  const track: ITrack = prepareTrack(context, relation.a, relation.b, whole);
  return sourceWay({
    speed: (second, side) => {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      if ("type" in end) return end;
      const x: number = end.placeRate[0]!;
      const z: number = end.placeRate[2]!;
      return Math.sqrt(x * x + z * z);
    },
    absent,
    order,
    unit,
    begun: whole.start,
    ended: whole.end,
    edges: track.cuts,
    resolution,
    shortest,
  });
}
