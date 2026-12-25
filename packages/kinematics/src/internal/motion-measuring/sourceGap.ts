import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { ITouchPair } from "../surface-touch/ITouchPair";
import { meetRound } from "../surface-touch/meetRound";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrack } from "./ITrack";
import type { ITrackEnd } from "./ITrackEnd";
import { instantRange } from "./instantRange";
import { placeOfEnd } from "./placeOfEnd";
import { sampleSeen } from "./sampleSeen";

/**
 * The distance of two surfaces neither of which stands for a whole plane. It is read at single
 * seconds, so its answer over a time is one by samples.
 *
 * @param track The upper frame seen from the lower one.
 */
export function sourceGap(
  track: ITrack,
  surface: ISurfacePoints,
  touch: ITouchPair,
  unit: AutoMovieStagingUnit,
): IMeasureSource {
  return {
    unit,
    cuts: track.cuts,
    ...sampleSeen((second, side) => {
      const end: ITrackEnd | IMeasureOpen = track.read(second, side);
      return "type" in end
        ? end
        : instantRange(meetRound(touch, surface, placeOfEnd(end)).distance);
    }),
  };
}
