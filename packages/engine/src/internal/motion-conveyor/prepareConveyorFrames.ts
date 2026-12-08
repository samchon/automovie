import type {
  IAutoMovieMotionConveyor,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { IConveyorSegmentLookup } from "./IConveyorSegmentLookup";
import type { ISegment } from "./ISegment";
import { placeConveyorSegment } from "./placeConveyorSegment";

/**
 * Prepare the readers of band points on a loop of segments: one point with its
 * own search, or ascending points with one search and a forward walk.
 *
 * Both readers place a point at `(station + travel(t)) mod length` on the last
 * segment that starts at or before it, so they agree bit for bit.
 */
export function prepareConveyorFrames(props: {
  segments: readonly ISegment[];
  length: number;
  travel: (t: number) => number;
  lookup: IConveyorSegmentLookup;
}): Pick<IAutoMovieMotionConveyor.IPrepared, "frame" | "prepareStations"> {
  const { segments, length, travel, lookup } = props;
  return {
    frame: (station: number): ((t: number) => IAutoMovieTransform) =>
      (t: number): IAutoMovieTransform => {
        const s: number = AutoMovieEngineMath.positiveModulo(station + travel(t), length);
        return placeConveyorSegment(segments[lookup.find(s)]!, s);
      },
    prepareStations: (
      stations: readonly number[],
    ): ((t: number) => readonly IAutoMovieTransform[]) => {
      const order: readonly number[] = stations.slice();
      return (t: number): readonly IAutoMovieTransform[] => {
        if (order.length === 0) return [];
        const shift: number = travel(t);
        let previous: number = AutoMovieEngineMath.positiveModulo(order[0]! + shift, length);
        let index: number = lookup.find(previous);
        const frames: IAutoMovieTransform[] = [placeConveyorSegment(segments[index]!, previous)];
        for (let i: number = 1; i < order.length; ++i) {
          const s: number = AutoMovieEngineMath.positiveModulo(order[i]! + shift, length);
          // A station that wrapped past the loop's end walks on from its start.
          index = lookup.advance(s < previous ? 0 : index, s);
          frames.push(placeConveyorSegment(segments[index]!, s));
          previous = s;
        }
        return frames;
      };
    },
  };
}
