import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieQuantity,
  IAutoMovieResolvedCoordinateUse,
} from "@automovie/interface";

import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMeasureSource } from "./IMeasureSource";
import { cutBodies } from "./cutBodies";
import { prepareEfforts } from "./prepareEfforts";
import { sampleSeen } from "./sampleSeen";
import { seenSeconds } from "./seenSeconds";

/**
 * The share of its strength that a coordinate needs, of a turn that several share the
 * greatest one. A tie that binds for a while bears and passes on only while it does, and a closed
 * loop until it lets go.
 *
 * Nothing bounds a load between two readings, so the answer over a time is one by samples. Where a
 * strength is not stated, the greatest load over all of them is told with it, so that one answer
 * holds for the whole time.
 *
 * @param efforts Reads the efforts of the body, shared by all questions about it.
 * @param question The place of these coordinates among those that `efforts` answers.
 */
export function sourceEffort(
  context: IMeasureContext,
  { body, coordinates }: IAutoMovieResolvedCoordinateUse,
  interval: IAutoMovieMotionInterval,
  efforts: ReturnType<typeof prepareEfforts> = prepareEfforts(context, body, [
    [...coordinates],
  ]),
  question: number = 0,
): IMeasureSource {
  const cuts: readonly number[] = [
    ...cutBodies(context.motion, [body], interval),
    ...efforts.cuts,
    ...(context.motion.bodies[body]!.opened ?? []).flatMap(({ second }) =>
      (second > interval.start && second < interval.end ? [second] : [])),
  ];
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IMeasureRange | IMeasureOpen => efforts.read(question, second, side);
  let greatest: ReadonlyMap<string, IAutoMovieQuantity> | null = null;
  const readGreatest = (): ReadonlyMap<string, IAutoMovieQuantity> => {
    const found: Map<string, IAutoMovieQuantity> = new Map();
    for (const second of seenSeconds(interval, cuts))
      for (
        const side of
        cuts.includes(second) || second === interval.end ? SIDES : SIDES.slice(1)
      ) {
        const one: IMeasureRange | IMeasureOpen = read(second, side);
        if (
          one.type === "open" &&
          one.needed &&
          (found.get(one.missing)?.value ??
          -1) < one.needed.value
        )
          found.set(one.missing, one.needed);
      }
    return found;
  };
  return {
    unit: "share",
    cuts,
    ...sampleSeen((second, side) => {
      const one: IMeasureRange | IMeasureOpen = read(second, side);
      if (one.type !== "open") return one;
      greatest ??= readGreatest();
      const needed: IAutoMovieQuantity | undefined = greatest.get(one.missing);
      return needed
        ? { ...one, missing: `${one.missing}, needed up to ${Number(needed.value.toPrecision(3))} ${needed.unit}` }
        : one;
    }),
  };
}

const SIDES: readonly AutoMovieCompilerSide[] = ["left", "right"];
