import type {
  AutoMovieCompilerSide,
  AutoMovieStagingUnit,
} from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";
import { instantRange } from "./instantRange";
import { prepareWay } from "./prepareWay";
import { sampleSeen } from "./sampleSeen";

/**
 * The sum of a speed since a begin, or the speed itself.
 *
 * Both are read at single seconds, so the answer over a time is one by samples.
 * For `order === 1` (speed itself), no integral is prepared so construction performs zero
 * speed reads and each distinct `(second, side)` reads `speed` once.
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
  const since: ((second: number) => readonly number[] | IMeasureOpen) | null =
    order === 0
      ? prepareWay({
          speeds: (second, side) => {
            const value: number | IMeasureOpen = speed(second, side);
            return typeof value === "number" ? [value] : value;
          },
          begun,
          cuts,
          whole: ended - begun,
          resolution,
          shortest,
        })
      : null;
  return {
    unit,
    cuts,
    ...sampleSeen((second, side) => {
      const found: number | readonly number[] | IMeasureOpen =
        absent(second, side) ??
        (since !== null ? since(second) : speed(second, side));
      if (typeof found === "number") return instantRange(found);
      return "type" in found ? found : instantRange(found[0]!);
    }),
  };
}
