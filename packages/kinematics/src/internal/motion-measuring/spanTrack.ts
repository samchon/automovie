import type { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { ITrackEnd } from "./ITrackEnd";
import type { ITrackSpan } from "./ITrackSpan";
import { spanControls } from "./spanControls";
import { spanErrors } from "./spanErrors";

/** Lay the cubics through both ends of a span and tell how far the movement can leave them. */
export function spanTrack(
  begin: ITrackEnd,
  end: ITrackEnd,
  seconds: number,
  bound: AutoMovieKinematicsFrameVariation.IVariation,
): ITrackSpan {
  return {
    seconds,
    begin,
    end,
    place: spanControls(
      begin.place,
      begin.placeRate,
      end.place,
      end.placeRate,
      seconds,
    ),
    axes: spanControls(
      begin.axes,
      begin.axesRate,
      end.axes,
      end.axesRate,
      seconds,
    ),
    placeErrors: spanErrors(bound.place[3]!, seconds),
    axesErrors: spanErrors(bound.axes[3]!, seconds),
    speed: bound.place[0]!,
    turning: bound.axes[0]!,
  };
}
