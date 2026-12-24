import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagedOrder,
} from "@automovie/interface";

import type { IPlayback } from "./IPlayback";

/**
 * Cut the time wherever a placement, an order or a relation begins or ends, and list
 * what holds between two cuts. A body begins and ends to exist with a placement.
 *
 * @param computed Which bodies are computed, by number.
 */
export function cutSections(
  motion: IAutoMovieStagedMotion,
  computed: readonly boolean[],
): Pick<IPlayback, "begins" | "sections"> {
  const { start, end } = motion.interval;
  const intervals: readonly IAutoMovieMotionInterval[] = [
    motion.interval,
    ...motion.bodies.flatMap((body, number) => (computed[number] ? body.placements.map((
      one,
    ) => one.interval) : [])),
    ...motion.orders.map((order) => order.interval),
    ...motion.relations.map((relation) => relation.interval),
  ];
  const seconds: Set<number> = new Set(
    intervals.flatMap((one) => [one.start, one.end]).filter(
      (second) => second < end || second === start,
    ),
  );
  const begins: Float64Array = Float64Array.from(seconds).sort((a, b) => a - b);
  return {
    begins,
    sections: Array.from(begins, (second) => {
      const holds = (one: IAutoMovieMotionInterval): boolean => one.start <= second && (one.end > second || start === end);
      const order: IAutoMovieStagedOrder | undefined = motion.orders.find(
        (one) => holds(one.interval),
      );
      return {
        order: order
          ? order.bodies.filter((body) => computed[body]!)
          : new Int32Array(0),
        placements: Int32Array.from(motion.bodies, (body, number) =>
          computed[number]
            ? body.placements.findIndex((one) => holds(one.interval))
            : -1,
        ),
        relations: Int32Array.from(
          motion.relations.flatMap(
            (relation, number) => (holds(relation.interval) ? [number] : []),
          ),
        ),
      };
    }),
  };
}
