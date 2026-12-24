import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { judgeWithin } from "../condition-judging/judgeWithin";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { createContext } from "../motion-measuring/createContext";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import { fillCells } from "./fillCells";
import { joinFaults } from "./joinFaults";

/**
 * Find where the measure that a goal wants leaves its bounds, by the judge that reads the
 * finished motion.
 *
 * The movement is written as it would be played for it. A time in which the judge could not
 * decide counts as a fault, so it can cost a solve and never hides a miss.
 */
export function measureFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  interval: IAutoMovieMotionInterval,
): IFaults {
  const { staging, schedule, pieces, masses, tracks = [] } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { readers, aim } = resolveMeasures(one, schedule.seconds);
  const { stated, tolerance, ...bounds } = aim!;
  const motion = AutoMovieKinematicsMotionWriting.write({
    staging,
    schedule,
    pieces,
    masses,
    loose: [],
    events: [],
  }).value;
  const judged = judgeWithin(
    createContext({ staging, schedule, motion, tracks }, null),
    readers,
    { type: "within", measure: 0, bounds, stated, tolerance, holds: true },
    interval,
    one.from === one.to ? "left" : "right",
  );
  const beyond = (value: number, second: number): number => {
    const at = (bound: IMeasureBound | null, none: number): number => bound?.from(second)[0] ??
      none;
    return Math.max(value - at(bounds.most, Infinity), 0) ||
      Math.min(value - at(bounds.least, -Infinity), 0);
  };
  const faults: IFault[] = [];
  let missing: string | null = null;
  let sampled: boolean = false;
  for (
    const { interval: part, miss, missing: lacks, value, by } of
    judged.ask(interval)
  ) {
    if (by === "samples") sampled = true;
    if (lacks !== null || value === null) {
      missing ??= lacks;
      continue;
    }
    if (miss.most <= 1) continue;
    const [first, last] = [
      beyond(value.first, part.start),
      beyond(value.last, part.end),
    ];
    const later: boolean = Math.abs(last) > Math.abs(first);
    const remains: number = later ? last : first;
    const weight: number = Math.abs(remains) / judged.tolerance;
    faults.push({
      interval: part,
      worst: later ? part.end : part.start,
      remains: { value: remains, unit: judged.unit },
      weight,
      cells: fillCells(
        part,
        (): number => (weight > 1 || !Number.isFinite(miss.most)
          ? weight
          : miss.most),
      ),
    });
  }
  return { faults: joinFaults(faults), missing, sampled };
}
