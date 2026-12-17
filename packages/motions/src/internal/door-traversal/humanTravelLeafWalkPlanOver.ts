import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import type { IWalkStationPlan } from "../walk-tempo/IWalkStationPlan";

/**
 * A paced walk laid over the act: its postures held on its last one after it
 * ends, its events in seconds and its windows as shares of the act, and a window open at its
 * end kept open to the act's.
 */
export function humanTravelLeafWalkPlanOver(
  walked: IWalkStationPlan,
  duration: number,
): IAutoMovieMotionHumanActionPlan {
  // The horizontal root reads the walk's own clock, which the act does not.
  const { horizontalRoot: _, ...paced }: IWalkStationPlan = walked;
  const scale: number = paced.end / duration;
  function share(was: number): number {
    return Math.min(1, was * scale);
  }
  function prepareOver(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation) => read(
      Math.min(t, paced.end),
      projection,
      evaluation,
    );
  }
  return {
    ...paced,
    end: duration,
    base: paced.base ?? { kind: "standing" },
    events: paced.events
      .filter(
        (event: IAutoMovieMotionHumanActionPlan["events"][number]): boolean =>
          event.time <= duration * (1 + 1e-9),
      )
      .map(
        (
          event: IAutoMovieMotionHumanActionPlan["events"][number],
        ): IAutoMovieMotionHumanActionPlan["events"][number] => ({
          ...event,
          time: Math.min(duration, event.time),
        }),
      ),
    contacts: paced.contacts
      .filter(
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          window.start * scale < 1,
      )
      .map(
        (
          window: IAutoMovieMotionHumanContactWindow,
        ): IAutoMovieMotionHumanContactWindow => ({
          ...window,
          start: share(window.start),
          end: window.end >= 1 ? 1 : share(window.end),
        }),
      ),
    posture: prepareOver(paced.posture),
    preparePosture: (channels) => prepareOver(paced.preparePosture?.(channels) ?? paced.posture),
  };
}
