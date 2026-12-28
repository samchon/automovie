import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { judgeWithin } from "../condition-judging/judgeWithin";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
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
 *
 * @param draft Writes that motion, once for all goals of a look.
 * @param context Builds the measure context once for all measure goals of a look.
 */
export function measureFaults(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "tracks">,
  number: number,
  interval: IAutoMovieMotionInterval,
  draft: () => IAutoMovieStagedMotion,
  context?: () => IMeasureContext,
): IFaults {
  const { staging, schedule, tracks = [] } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { readers, aim } = resolveMeasures(one, schedule.seconds);
  const { stated, tolerance, ...bounds } = aim!;
  const judged = judgeWithin(
    context !== undefined
      ? context()
      : createContext({ staging, schedule, motion: draft(), tracks }, null),
    readers,
    { type: "within", measure: 0, bounds, stated, tolerance, holds: true },
    interval,
    one.from === one.to ? "left" : "right",
    true,
  );
  const beyond = (value: number, second: number): number => {
    const at = (bound: IMeasureBound | null, none: number): number => bound?.from(second)[0] ??
      none;
    return Math.max(value - at(bounds.most, Infinity), 0) ||
      Math.min(value - at(bounds.least, -Infinity), 0);
  };
  const faults: IFault[] = [];
  let missing: string | null = null;
  for (
    const { interval: part, miss, missing: lacks, value, local, hidden = [], stalled, worst } of
    judged.ask(interval)
  ) {
    for (const evidence of local || stalled ? [local, ...hidden] : hidden) {
      const remains = evidence?.extreme?.[1] ?? 0;
      const weight = Math.abs(remains) / judged.tolerance;
      faults.push({
        interval: part, worst: null, ...(evidence ? { local: evidence } : {}),
        remains: { value: remains, unit: judged.unit }, weight,
        cells: fillCells(part, () => weight),
      });
    }
    if (local || stalled) continue;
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
    let remains: number = later ? last : first;
    let second: number = later ? part.end : part.start;
    if (worst !== undefined && worst > part.start && worst < part.end) {
      const peak = judged.enclose(worst, worst, null).value;
      if (peak) {
        const inside: number = beyond(peak.first, worst);
        if (Math.abs(inside) > Math.abs(remains) ||
          (Math.abs(inside) === Math.abs(remains) && worst < second)) {
          remains = inside;
          second = worst;
        }
      }
    }
    const weight: number = Math.abs(remains) / judged.tolerance;
    // An open upper bound gives no stronger witness than the two ends.
    const cell: number = weight <= 1 && miss.most < Infinity
      ? miss.most
      : weight;
    faults.push({
      interval: part,
      worst: second,
      remains: { value: remains, unit: judged.unit },
      weight,
      cells: fillCells(part, () => cell),
    });
  }
  return { faults: joinFaults(faults), missing };
}
