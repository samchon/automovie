import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanComposed,
} from "@automovie/interface";

import { prepareFindEnteredHumanSegment } from "../action-placement/prepareFindEnteredHumanSegment";
import { HUMAN_SETTLEMENT_READERS } from "./HUMAN_SETTLEMENT_READERS";
import type { IHumanFramePerson } from "./IHumanFramePerson";
import type { IHumanFrameSegment } from "./IHumanFrameSegment";

/**
 * Bind a person's display clock, including placement that can settle during a
 * read.
 *
 * Past the end of the last action the clock holds that action's end. An action
 * chosen through the entry allowance is read from its entry. `held` tells the
 * reader the shown second was held back from the asked one.
 */
export function prepareReadHumanDisplay<Sample>(
  person: IHumanFramePerson,
  read: (
    time: number,
    segment: IHumanFrameSegment | undefined,
    channels: readonly AutoMovieMotionHumanChannel[] | undefined,
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    entering: number | undefined,
    held: boolean,
    requested: number,
  ) => Sample,
): (
  t: number,
  channels?: readonly AutoMovieMotionHumanChannel[],
  near?: IAutoMovieMotionHumanComposed.INear,
  entering?: number,
) => Sample {
  const placed: (t: number) => IHumanFrameSegment | undefined =
    prepareFindEnteredHumanSegment(person.segments);
  return (
    t: number,
    channels?: readonly AutoMovieMotionHumanChannel[],
    near?: IAutoMovieMotionHumanComposed.INear,
    entering?: number,
  ): Sample => {
    const settled: IHumanFramePerson["entered"] = person.entered;
    const clamped: number = Math.min(
      t,
      person.segments.at(-1)?.end ?? Infinity,
    );
    const at: IHumanFrameSegment | undefined = (settled ?? placed)(clamped);
    const shown: number = at?.composed.representative(clamped) ?? clamped;
    // Only the settlement owner can consume a known selection. Other
    // callbacks may install a selector or change placement during the read.
    const ready: IHumanFramePerson["ready"] = person.ready;
    if (ready !== undefined) {
      const owner: ReturnType<typeof HUMAN_SETTLEMENT_READERS.get> =
        HUMAN_SETTLEMENT_READERS.get(ready);
      if (
        owner?.person === person && owner.selector === settled &&
        at !== undefined &&
        (shown === clamped || (at.entryTime <= shown && shown <= clamped)) &&
        "index" in at && typeof at.index === "number"
      )
        owner.ensure(at.index);
      else ready.call(person, shown);
    }
    const segment: IHumanFrameSegment | undefined =
      settled === undefined
        ? (person.entered ?? placed)(shown)
        : shown === clamped ||
            (at !== undefined && at.entryTime <= shown && shown <= clamped)
          ? at
          : settled(shown);
    const time: number =
      segment === undefined ? shown : Math.max(shown, segment.entryTime);
    return read(
      time,
      segment,
      channels,
      near,
      entering,
      shown < clamped || clamped < t,
      t,
    );
  };
}
