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
  type Row = ReturnType<AutoMovieKinematicsLoadReading.IReader["read"]>;
  type Answer = NonNullable<Row[number]>;
  // Retain only active slots. The public reader still returns one independent entry per relation.
  const answers = new Map<number, { size: number; active: [number, Answer][] }>();
  return {
    read: (second, side) => {
      let low: number = 0;
      let high: number = phases.length - 1;
      while (low <= high) {
        const middle: number = (low + high) >> 1;
        const interval = phases[middle]!.interval;
        if (holdsAt(interval, second, side)) {
          let cached = answers.get(middle);
          if (cached === undefined) {
            const row = read(interval.start, "right");
            const active: [number, Answer][] = [];
            for (const [index, answer] of row.entries())
              if (answer !== null) active.push([index, answer]);
            cached = { size: row.length, active };
            answers.set(middle, cached);
          }
          const row = new Array<Answer | null>(cached.size).fill(null);
          for (const [index, answer] of cached.active)
            row[index] = answer.type === "unknown" ? { ...answer } : {
              type: "loaded",
              force: { ...answer.force },
              point: { ...answer.point },
              moment: { ...answer.moment },
            };
          return row;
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
