import type {
  IAutoMovieFilmTimelineSegment,
  IAutoMovieProductionFilmFrameForShotTime,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import { lastFrameAtOrBefore } from "./lastFrameAtOrBefore";
import { productionFilmEffectTimelineFrameRate } from "./productionFilmEffectTimelineFrameRate";

export function productionFilmFrameForShotTime(
  props: IAutoMovieProductionFilmFrameForShotTime.IProps,
): number | null {
  const frameRate: IAutoMovieProductionFrameRate =
    productionFilmEffectTimelineFrameRate(props.timeline);
  if (props.time < 0) return null;
  const sourceFrame: number | null = lastFrameAtOrBefore(
    props.time,
    frameRate,
  );
  if (sourceFrame === null) return null;
  const candidates: IAutoMovieFilmTimelineSegment[] =
    props.timeline.segments.filter(
      (segment: IAutoMovieFilmTimelineSegment): boolean =>
        segment.shot === props.shot &&
        sourceFrame >= segment.sourceInFrame &&
        sourceFrame < segment.sourceOutFrame,
    );
  if (candidates.length !== 1) return null;
  const segment: IAutoMovieFilmTimelineSegment = candidates[0]!;
  return segment.startFrame + sourceFrame - segment.sourceInFrame;
}
