import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { humanMotionChannels } from "../../action-channels/humanMotionChannels";
import type { IMoving } from "./IMoving";

/**
 * Whether a person's composed motion has no key between two seconds and no
 * live input, so their pose holds.
 */
export function prepareStill(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segments: readonly IAutoMovieMotionHumanSegment[],
): (from: number, to: number) => boolean {
  const moving: readonly IMoving[] = segments.map(
    (segment: IAutoMovieMotionHumanSegment): IMoving => ({
      start: segment.entryTime,
      end:
        segment.motion.inputs.length === 0 &&
        humanMotionChannels(segment.composed.motion).length === 0
          ? segment.offset + segment.motion.end
          : Infinity,
    }),
  );
  const layered: boolean = person.layers.length !== 0;
  return (from: number, to: number): boolean =>
    moving.every(
      ({ start, end }: IMoving): boolean => start > to || end <= from,
    ) && !layered;
}
