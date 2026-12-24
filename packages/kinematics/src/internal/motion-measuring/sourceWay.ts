import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
} from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { prepareWay } from "./prepareWay";
import { rangeOf } from "./rangeOf";
import { sampleMeasure } from "./sampleMeasure";

/**
 * The sum of a speed since a begin, or the speed itself.
 *
 * Nothing bounds the speed between two readings, so the answer is one by samples.
 *
 * @param props.absent What is missing at a second, before anything is read there.
 * @param props.order 0 for the sum, 1 for the speed.
 * @param props.edges Seconds at which the speed is not smooth, in any order.
 * @param props.ended Second up to which the error of the sum may add up.
 */
export function sourceWay(props: {
  readonly speed: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => number | IMeasureOpen;
  readonly absent: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IMeasureOpen | null;
  readonly order: 0 | 1;
  readonly unit: AutoMovieStagingUnit;
  readonly begun: number;
  readonly ended: number;
  readonly edges: readonly number[];
  readonly resolution: number;
  readonly shortest: number;
}): IMeasureSource {
  const { speed, absent, order, unit, begun, ended, resolution, shortest } = props;
  const cuts: readonly number[] = [...new Set([begun, ended, ...props.edges])].sort(
    (one, other) => one - other,
  );
  const since = prepareWay({
    speeds: (second, side) => {
      const value: number | IMeasureOpen = speed(second, side);
      return typeof value === "number" ? [value] : value;
    },
    begun,
    cuts,
    whole: ended - begun,
    resolution,
    shortest,
  });
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => {
    const found: number | readonly number[] | IMeasureOpen = absent(second, side) ??
      (order === 0 ? since(second) : speed(second, side));
    const value: number | IMeasureOpen = typeof found === "number"
      ? found
      : "type" in found
        ? found
        : found[0]!;
    return typeof value === "number"
      ? rangeOf(
          { least: value, most: value, first: value, last: value },
          "samples",
        )
      : value;
  };
  return {
    unit,
    cuts,
    enclose: (start, end) => sampleMeasure(read, start, end, null),
    read,
  };
}
