import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IMeasureContext } from "./IMeasureContext";
import { hasStandingLoads } from "./hasStandingLoads";

/**
 * A resting motion needs one support evaluation per active phase. Require constant
 * cubics exactly, because a tiny displacement can have a large acceleration. Every
 * change of holder, presence or placement must also be a phase boundary.
 */
export function standingLoads(
  context: IMeasureContext,
  read: AutoMovieKinematicsLoadReading.IReader["read"],
): Pick<AutoMovieKinematicsLoadReading.IReader, "read"> | null {
  if (!hasStandingLoads(context)) return null;
  const { phases } = context.schedule;
  const answers: (ReturnType<AutoMovieKinematicsLoadReading.IReader["read"]> | undefined)[] =
    Array.from({ length: phases.length }, (): undefined => undefined);
  return {
    read: (second, side) => {
      let low: number = 0;
      let high: number = phases.length - 1;
      while (low <= high) {
        const middle: number = (low + high) >> 1;
        const interval = phases[middle]!.interval;
        if (holdsAt(interval, second, side)) {
          let cached = answers[middle];
          if (cached === undefined) {
            cached = read(interval.start, "right");
            answers[middle] = cached;
          }
          return cached.map((answer) =>
            answer === null ? null
              : answer.type === "unknown" ? { ...answer }
                : {
                    type: "loaded",
                    force: { ...answer.force },
                    point: { ...answer.point },
                    moment: { ...answer.moment },
                  });
        }
        if (
          second < interval.start || (second === interval.start && side === "left")
        )
          high = middle - 1;
        else low = middle + 1;
      }
      return read(second, side);
    },
  };
}
