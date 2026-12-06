import type {
  IAutoMovieFilmTimelineSegment,
  IAutoMovieProductionFrameRate,
  IAutoMovieProjectProductionShotEffectFilmIntervals,
  IAutoMovieShotEffect,
  IAutoMovieShotEffectFilmInterval,
} from "@automovie/interface";

import type { IShotEffectSourceInterval } from "./IShotEffectSourceInterval";
import { productionFilmEffectTimelineFrameRate } from "./productionFilmEffectTimelineFrameRate";
import { shotEffectSourceInterval } from "./shotEffectSourceInterval";

export function projectProductionShotEffectFilmIntervals(
  props: IAutoMovieProjectProductionShotEffectFilmIntervals.IProps,
): IAutoMovieShotEffectFilmInterval[] {
  const frameRate: IAutoMovieProductionFrameRate =
    productionFilmEffectTimelineFrameRate(props.timeline);
  return props.timeline.segments.flatMap(
    (
      segment: IAutoMovieFilmTimelineSegment,
    ): IAutoMovieShotEffectFilmInterval[] => {
      const shot:
        | IAutoMovieProjectProductionShotEffectFilmIntervals.IPropsShotsEntry
        | undefined = props.shots.find(
        (
          candidate: IAutoMovieProjectProductionShotEffectFilmIntervals.IPropsShotsEntry,
        ): boolean => candidate.id === segment.shot,
      );
      if (shot === undefined) return [];
      const intervals: IShotEffectSourceInterval[] = shot.effects.map(
        (effect: IAutoMovieShotEffect): IShotEffectSourceInterval =>
          shotEffectSourceInterval(effect, segment.shot, frameRate),
      );
      return intervals.flatMap(
        (
          interval: IShotEffectSourceInterval,
        ): IAutoMovieShotEffectFilmInterval[] => {
          const start: number = Math.max(
            segment.sourceInFrame,
            interval.startFrame,
          );
          const end: number = Math.min(
            segment.sourceOutFrame,
            interval.endFrame,
          );
          return end <= start
            ? []
            : [
                {
                  cue: interval.effect.id,
                  shot: segment.shot,
                  zone: interval.effect.zone,
                  startFrame:
                    segment.startFrame + start - segment.sourceInFrame,
                  endFrame: segment.startFrame + end - segment.sourceInFrame,
                },
              ];
        },
      );
    },
  );
}
