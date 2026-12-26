import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IMeasureContext } from "./IMeasureContext";

/**
 * A resting motion needs one support evaluation per active phase. Require constant
 * cubics exactly, because a tiny displacement can have a large acceleration. Every
 * change of holder, presence or placement must also be a phase boundary.
 */
export function standingLoads(
  { motion, schedule, staging, influences }: IMeasureContext,
  read: AutoMovieKinematicsLoadReading.IReader["read"],
): AutoMovieKinematicsLoadReading.IReader | null {
  if (motion.relations.length === 0 || influences?.length)
    return null;
  for (const { statement } of staging.statements)
    if (statement.type === "relation" && statement.load !== undefined)
      return null;
  for (const { coefficients, repeats, times } of motion.curves) {
    if (repeats !== undefined || times.length !== 2) return null;
    for (let i: number = 0; i < coefficients.length; ++i)
      if (i % 4 !== 0 && coefficients[i] !== 0) return null;
  }
  const { phases } = schedule;
  const borders: Set<number> = new Set();
  for (const { interval: { start, end } } of phases) {
    if (!(start < end)) return null;
    borders.add(start);
    borders.add(end);
  }
  // A plain relation boundary changes the selected phase. An impulse, a speed
  // condition or any other event still needs an instantaneous evaluation.
  for (const { kind, second, impulse, speed } of motion.events)
    if ((kind !== "begin" && kind !== "end") || !borders.has(second) ||
        impulse !== null || speed !== null)
      return null;
  const whole = ({ start, end }: IAutoMovieMotionInterval): boolean =>
    start < end && borders.has(start) && borders.has(end);
  for (const body of motion.bodies)
    if (body.loose.length || body.parted?.length || body.opened?.length ||
        !body.exists.every(whole) || !body.placements.every(({ interval }) => whole(interval)))
      return null;
  if (!motion.relations.every(({ interval }) => whole(interval))) return null;

  const answers = phases.map(({ interval: { start } }) => read(start, "right"));
  return {
    read: (second, side) => {
      let low: number = 0;
      let high: number = phases.length - 1;
      while (low <= high) {
        const middle: number = (low + high) >> 1;
        const interval = phases[middle]!.interval;
        if (holdsAt(interval, second, side))
          return answers[middle]!.map((answer) =>
            answer === null ? null
              : answer.type === "unknown" ? { ...answer }
                : {
                    type: "loaded",
                    force: { ...answer.force },
                    point: { ...answer.point },
                    moment: { ...answer.moment },
                  });
        if (second < interval.start || (second === interval.start && side === "left"))
          high = middle - 1;
        else low = middle + 1;
      }
      return read(second, side);
    },
  };
}
