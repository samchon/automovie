import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPhase,
} from "@automovie/interface";

import { listMovementKnots } from "../mass-movement/listMovementKnots";
import type { IBearing } from "./IBearing";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { actingInfluence } from "./actingInfluence";
import { carriedGroup } from "./carriedGroup";
import { instantRange } from "./instantRange";
import { measureBearing } from "./measureBearing";
import { sampleSeen } from "./sampleSeen";

/**
 * The reserve of some bodies, with all that they carry, before they tip over their contacts.
 *
 * @param resolution Metres to which the reserve is found.
 */
export function sourceSupport(
  context: IMeasureContext,
  bodies: Int32Array,
  interval: IAutoMovieMotionInterval,
  resolution: number,
): IMeasureSource {
  const { pieces, schedule, staging } = context;
  const groupAt = (second: number, side: AutoMovieCompilerSide): Int32Array =>
    carriedGroup(context, bodies, second, side);
  const { enclose, read } = sampleSeen((second, side) => {
    const found: IBearing | IMeasureOpen = measureBearing(
      context,
      bodies,
      second,
      side,
      resolution,
      false,
    );
    return "type" in found ? found : instantRange(found.support.reserve);
  });
  const inside = (
    { interval: { start, end } }: IAutoMovieResolvedPhase,
  ): boolean => start < interval.end && end > interval.start;
  const cuts = (): readonly number[] =>
    schedule.phases.filter(inside).flatMap(({ interval: phase }) =>
      listMovementKnots(
        staging,
        pieces,
        groupAt(phase.start + (phase.end - phase.start) / 2, "right"),
        [],
        phase,
      ),
    );
  return {
    unit: "m",
    cuts: interval.start < interval.end ? cuts() : [],
    enclose: (start, end): IMeasureRange | IMeasureOpen => {
      const influence: string | null = actingInfluence(
        context,
        groupAt(start, "right"),
        { start, end },
      );
      return influence === null
        ? enclose(start, end)
        : { type: "open", missing: influence, halve: false };
    },
    read,
  };
}
