import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanWalkStation,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepare as humanFormationPrepare } from "../ensemble/human-formation/prepare";

/*
 * The film second a walk's station ends: its `until`, or its frame's rest.
 * Parameter context: The walk's context.
 * Parameter station: The station.
 * Returns: The second.
 * When a fixed or guide frame's station names no end,
 * or it ends before the action starts.
 */
export function walkStationRests(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWalkStation.IStationed>,
  station: IAutoMovieMotionHumanFormation.IStation,
): number {
  const end: number | null =
    station.end ?? humanFormationPrepare(station.formation).end;
  if (end === null && station.formation.frame.kind === "fixed")
    return context.offset;
  if (end === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "station.until",
      value: undefined,
      reason:
        "the station follows a guide, whose rest only the guide's own actions decide",
      fix: "give the station the film second it ends (until)",
    });
  if (end < context.offset)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "station.until",
      value: end,
      feasible: {
        kind: "range",
        minimum: context.offset,
        maximum: null,
        unit: "s",
      },
      reason: `the station ends at ${end.toFixed(3)} s, before the walk starts at ${context.offset.toFixed(3)} s`,
      fix: "start the walk before its station ends, or end the station later",
    });
  return end;
}
