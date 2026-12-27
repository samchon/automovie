import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagedOrder,
  IAutoMovieStagedParted,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";

import type { IPlayback } from "./IPlayback";
import { locatePiece } from "./locatePiece";
import type { momentWithin } from "./momentWithin";
import { partedDuring } from "./partedDuring";

/**
 * Cut the time wherever a placement, an order, an opening or a relation begins or ends,
 * and list what holds between two cuts. A body begins and ends to exist with a placement.
 *
 * @param computed Bodies that may be needed anywhere in the motion, by number.
 * @param asked Bodies to return, or null when all computed bodies were asked for.
 * @param only The only moment that is read, or `null`. Its section is then the only one.
 */
export function cutSections(
  motion: IAutoMovieStagedMotion,
  computed: readonly boolean[],
  asked: readonly boolean[] | null,
  only: ReturnType<typeof momentWithin> | null = null,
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
  const openSeconds: readonly number[] = motion.bodies.flatMap((body, number) =>
    computed[number] && body.opened ? body.opened.map(({ second }) => second) : [],
  );
  const seconds: Set<number> = new Set(
    [...intervals.flatMap((one) => [one.start, one.end]), ...openSeconds].filter(
      (second) => (second >= start && second < end) || second === start,
    ),
  );
  const cuts: Float64Array = Float64Array.from(seconds).sort((a, b) => a - b);
  const section: number = only === null ? -1 : locatePiece(cuts, cuts.length, only.second, only.side);
  const begins: Float64Array = section < 0 ? cuts : cuts.subarray(section, section + 1);
  return {
    begins,
    sections: Array.from(begins, (second) => {
      const holds = (one: IAutoMovieMotionInterval): boolean => one.start <= second && (one.end > second || start === end);
      const order: IAutoMovieStagedOrder | undefined = motion.orders.find(
        (one) => holds(one.interval),
      );
      const placements: Int32Array = Int32Array.from(motion.bodies, (body, number) =>
        computed[number]
          ? body.placements.findIndex((one) => holds(one.interval))
          : -1,
      );
      // A holder precedes everything it holds. Following that order backwards
      // visits each requested body's current chain before filtering the order.
      const active: boolean[] | null = asked && order ? [...asked] : null;
      if (active && order)
        for (let index: number = order.bodies.length - 1; index >= 0; --index) {
          const body: number = order.bodies[index]!;
          if (!active[body]) continue;
          const placement: IAutoMovieStagedPlacement | undefined = motion.bodies[body]!.placements[placements[body]!];
          if (placement?.type === "held") active[placement.body] = true;
        }
      const selected: readonly boolean[] = active ?? computed;
      const parted: (readonly IAutoMovieStagedParted[])[] = motion.bodies.map((body, number) => {
        const placementIndex: number = placements[number]!;
        if (placementIndex < 0) return EMPTY_PARTED;
        const list = partedDuring(body, body.placements[placementIndex]!);
        return list.length === 0 ? EMPTY_PARTED : list;
      });
      const partedLinks: (readonly number[])[] = parted.map((list) =>
        list.length === 0 ? EMPTY_NUMBERS : list.map(({ link }) => link),
      );
      const opened: (readonly number[])[] = motion.bodies.map((body, number) => {
        if (!computed[number] || !body.opened || body.opened.length === 0)
          return EMPTY_NUMBERS;
        const list: number[] = [];
        for (const entry of body.opened)
          if (entry.second <= second) list.push(entry.coupling);
        return list.length === 0 ? EMPTY_NUMBERS : list;
      });
      return {
        order: order
          ? order.bodies.filter((body: number): boolean => selected[body]!)
          : new Int32Array(0),
        placements,
        relations: Int32Array.from(
          motion.relations.flatMap(
            (relation, number) => (holds(relation.interval) ? [number] : []),
          ),
        ),
        parted,
        partedLinks,
        opened,
      };
    }),
  };
}

const EMPTY_PARTED: readonly IAutoMovieStagedParted[] = [];
const EMPTY_NUMBERS: readonly number[] = [];
