import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { ITouch } from "../staging-reporting/ITouch";
import { movesLink } from "../staging-reporting/movesLink";
import type { IPairGround } from "./IPairGround";
import type { IPairTable } from "./IPairTable";
import { preparePairGround } from "./preparePairGround";

/**
 * Prepare what every pair of a motion has to keep.
 *
 * The time is cut wherever what exists, what holds it or what a pair has to keep can change. The
 * begin and the end of each touch are such cuts, because another way may lead there and not away.
 *
 * @param rigs What the rig of each body states between its own solids.
 * @param edges Further seconds at which the time is cut.
 * @param ground What `preparePairGround` has found for this staging and these seconds, where
 *   somebody has it already.
 */
export function preparePairTable(
  context: IMeasureContext,
  rigs: readonly (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[],
  edges: readonly number[] = [],
  ground: IPairGround = preparePairGround(context, rigs),
): IPairTable {
  const { motion } = context;
  const touches: readonly ITouch[] = ground.touchesOf(context);
  let moves: readonly boolean[] | undefined;
  return {
    all: ground.all,
    shapes: ground.shapes,
    meetings: ground.meetings,
    touches,
    times: cutTimes(),
    get moves() {
      moves ??= motion.bodies.map(({ rig }, body) =>
        rig.links.some((_, link) => movesLink(motion, body, link)));
      return moves;
    },
    during: ({ start, end }) => {
      const middle = start + (end - start) / 2;
      // A meeting that ends at the cut still counts at that instant,
      // but it cannot decide the next span when its midpoint rounds back.
      return start < middle && middle < end
        ? ground.during(middle, touches)
        : ground.during(start, touches, end);
    },
    pairsOf: ground.pairsOf,
  };

  function cutTimes(): readonly IAutoMovieMotionInterval[] {
    const { start, end } = motion.interval;
    const cuts: readonly number[] = [
      ...edges,
      ...ground.cuts,
      ...motion.bodies.flatMap(({ placements }) => placements.flatMap((
        { interval },
      ) => [interval.start, interval.end])),
      ...touches.flatMap(({ core, interval }) => [interval.start, interval.end, core.start, core.end]),
    ];
    const inside: readonly number[] = [...new Set(cuts)].filter((cut) => cut > start && cut < end).sort(
      (a, b) => a - b,
    );
    const borders: readonly number[] = [start, ...inside, end];
    return borders.slice(1).map((to, index) => ({
      start: borders[index]!,
      end: to,
    }));
  }
}
