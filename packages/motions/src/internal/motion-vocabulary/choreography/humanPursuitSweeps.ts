import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanScheduledInstantSavedReference,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanGazeModifier } from "../../gaze/IHumanGazeModifier";
import { prepareHumanGazeLayer } from "../../gaze/prepareHumanGazeLayer";
import { HUMAN_PURSUIT_SEARCH } from "./HUMAN_PURSUIT_SEARCH";

/**
 * The looks of a search: at each stop the eyes
 * and the head turn `SEARCH.aside` degrees to the left for the first half of
 * the stop and to the right for the second, then return ahead. Each is
 * windowed on its stop's anchor, so it needs no film second.
 * Parameter count: How many stops the search has.
 * Parameter name: The stops' anchor prefix given to `search`; `search` when
 * absent.
 * Parameter pause: Seconds stood at each place, as given to `search`.
 * Returns: One anchored gaze modifier factory per stop.
 */
export function humanPursuitSweeps(
  count: number,
  name: string = "search",
  pause: number = HUMAN_PURSUIT_SEARCH.pause,
): IScheduledGaze[] {
  const to = (sign: number): IAutoMovieVector3 => ({
    x: 2 * sign * Math.sin((HUMAN_PURSUIT_SEARCH.aside * Math.PI) / 180),
    y: 1.5,
    z: 2 * Math.cos((HUMAN_PURSUIT_SEARCH.aside * Math.PI) / 180),
  });
  const left: IAutoMovieVector3 = to(1);
  const right: IAutoMovieVector3 = to(-1);
  const half: number = pause / 2;
  return Array.from(
    { length: count },
    (_: unknown, index: number): IScheduledGaze => ({
      start: { of: `${name}${index}` },
      end: { of: `${name}${index}`, event: "end" },
      layer: (
        window: IAutoMovieMotionHumanLayer.IWindow,
      ): IHumanGazeModifier =>
        prepareHumanGazeLayer(
          [
            {
              target: { kind: "point", at: left, frame: "performer" },
              start: window.start,
              end: window.start + half,
              with: "head",
            },
            {
              target: { kind: "point", at: right, frame: "performer" },
              start: window.start + half,
              end: window.end,
              with: "head",
            },
          ],
          `${name}Look${index}`,
        ),
    }),
  );
}

/** A search stop's anchor window and its internal gaze modifier factory. */
interface IScheduledGaze {
  start: IAutoMovieMotionHumanScheduledInstantSavedReference;
  end: IAutoMovieMotionHumanScheduledInstantSavedReference;
  layer(window: IAutoMovieMotionHumanLayer.IWindow): IHumanGazeModifier;
}
