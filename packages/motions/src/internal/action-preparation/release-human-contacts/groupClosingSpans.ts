import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../../body-kinematics/HUMAN_POSTURE_LIMBS";
import type { IClosing } from "./IClosing";
import type { IClosingSpan } from "./IClosingSpan";

/**
 * The spans each limb's tracks close it over, by limb, in start order.
 *
 * The range facts are built once and each consumer looks up its own item's
 * list, as OpenTimelineIO's `track_trimmed_to_range` builds its `track_map`
 * before trimming each child (OpenTimelineIO 363d71e,
 * `src/opentimelineio/trackAlgorithm.cpp` L22-L85, Apache-2.0). A stable sort
 * keeps tied starts in track order.
 */
export function groupClosingSpans(
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
  motionEnd: number,
): Map<AutoMovieHumanLimb, IClosingSpan[]> {
  const closings: readonly IClosing[] = tracks
    .flatMap((track: IAutoMovieMotionHumanPreparedTrack): IClosing[] => {
      const span: IClosingSpan = {
        start: track.start / motionEnd,
        end: track.end / motionEnd,
      };
      return track.type === "limb" && !track.retainsSupport
        ? [{ channel: track.limb, span }]
        : track.type === "posture" && track.over
          ? HUMAN_POSTURE_LIMBS.flatMap(
              (channel: AutoMovieHumanLimb): IClosing[] =>
                track.driven.includes(channel) ? [{ channel, span }] : [],
            )
          : [];
    })
    .sort((a: IClosing, b: IClosing): number => a.span.start - b.span.start);
  const spansByLimb: Map<AutoMovieHumanLimb, IClosingSpan[]> = new Map();
  for (const { channel, span } of closings) {
    const spans: IClosingSpan[] | undefined = spansByLimb.get(channel);
    if (spans === undefined) spansByLimb.set(channel, [span]);
    else spans.push(span);
  }
  return spansByLimb;
}
