import type {
  IMotionKeyLocation,
  IMotionKeyMeasure,
} from "../prepareMotionKeyClock";
import { prepareMinimumJerk } from "../motion-sampling/prepareMinimumJerk";
import type { ILane } from "./ILane";
import type { ILaneSpan } from "./ILaneSpan";
import type { ILiveLane } from "./ILiveLane";
import type { ILiveLaneSpan } from "./ILiveLaneSpan";
import type { ISpan } from "./ISpan";
import { minimumJerkRateScale } from "./minimumJerkRateScale";

/**
 * Bind a channel's lanes to its value and one-sided rate readers.
 *
 * Stop segments read the minimum-jerk share; keys read their exact values
 * and one-sided tangents, and holds and the outer ends read a zero rate.
 */
export function bindLanes<T>(
  lanes: readonly ILane[],
  spans: readonly ISpan[],
  collect: (read: (axis: number) => number) => T,
): IMotionKeyMeasure<T, T> {
  const keys: ILiveLane[] = lanes.map(
    ({ values, incoming, outgoing }: ILane): ILiveLane => ({
      values,
      incoming,
      outgoing,
    }),
  );

  const playback: ILiveLaneSpan[][] = spans.map(
    (span: ISpan): ILiveLaneSpan[] =>
      span.lanes.map(
        ({ at, speed }: ILaneSpan): ILiveLaneSpan => ({ at, speed }),
      ),
  );
  const stops: boolean[] = spans.map((span: ISpan): boolean => span.stop);
  const last: number = spans.length;
  const minimumJerkShare: (u: number) => number = prepareMinimumJerk().share;
  return {
    value: (at: IMotionKeyLocation): T => {
      if (at.type !== "inside")
        return collect((axis: number): number => keys[axis]!.values[at.key]!);
      const u: number = at.share;
      const share: number = stops[at.segment] ? minimumJerkShare(u) : u;
      return collect((axis: number): number =>
        playback[at.segment]![axis]!.at(share),
      );
    },
    rate: (at: IMotionKeyLocation, incoming: boolean): T => {
      if (at.type === "inside") {
        const u: number = at.share;
        const share: number = stops[at.segment] ? minimumJerkRateScale(u) : u;
        return collect((axis: number): number =>
          playback[at.segment]![axis]!.speed(share),
        );
      }
      if (at.type === "hold" || (incoming ? at.key === 0 : at.key === last))
        return collect((): number => 0);
      return collect(
        (axis: number): number =>
          (incoming ? keys[axis]!.incoming : keys[axis]!.outgoing)[at.key]!,
      );
    },
  };
}
