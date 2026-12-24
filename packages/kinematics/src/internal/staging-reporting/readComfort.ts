import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagingReportComfort,
} from "@automovie/interface";

import type { IComfortUse } from "../motion-measuring/IComfortUse";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { integrateComfort } from "../motion-measuring/integrateComfort";
import { sourceComfort } from "../motion-measuring/sourceComfort";
import { clipTimes } from "./clipTimes";
import { leastValue } from "./leastValue";
import { rigCoordinate } from "./rigCoordinate";
import { sourceOpposite } from "./sourceOpposite";

/**
 * Read how easy the poses of a body are over its life in the motion of a context.
 *
 * Mean and way are closed integrals. The greatest value is enclosed. A body that exists for
 * one instant has the value of that instant as its mean.
 *
 * @param uses The coordinates whose comfort counts.
 * @returns `null` for a body that never exists in the motion.
 */
export function readComfort(
  context: IMeasureContext,
  number: number,
  uses: readonly IComfortUse[],
): IAutoMovieStagingReportComfort.IValue | null {
  const { motion } = context;
  const { time } = context.staging.staging.tolerance;
  const body: IAutoMovieStagedBody = motion.bodies[number]!;
  let [comfort, change, seconds]: [number, number, number] = [0, 0, 0];
  let most: { readonly value: number; readonly at: number; readonly during: IAutoMovieMotionInterval } | null = null;
  for (const during of clipTimes(body.exists, motion.interval)) {
    const source: IMeasureSource = sourceComfort(context, number, null, during);
    const part = integrateComfort(motion, body, uses, during);
    [comfort, change, seconds] = [comfort + part.comfort, change + part.change, seconds + during.end - during.start];
    const found = leastValue(
      sourceOpposite(source),
      during,
      RESOLUTION * boundComfort(source, during),
      time,
    );
    if (typeof found === "string") continue;
    if (most === null || -found.value > most.value)
      most = { value: -found.value, at: found.second, during };
  }
  if (most === null) return null;

  const { at, during, value } = most;
  const adds = ({ coordinate }: IComfortUse): number => {
    const single: IMeasureSource = sourceComfort(
      context,
      number,
      [{ body: number, coordinates: Int32Array.of(coordinate), shares: null }],
      { start: at, end: at },
    );
    const read: IMeasureRange | IMeasureOpen = single.read(
      at,
      at === during.start ? "right" : "left",
    );
    return read.type === "open" ? 0 : read.first;
  };
  let [first, greatest]: [IComfortUse, number] = [uses[0]!, -Infinity];
  for (const use of uses) {
    const added: number = adds(use);
    if (added > greatest) [first, greatest] = [use, added];
  }
  return {
    mean: seconds > 0 ? comfort / seconds : value,
    most: value,
    at,
    coordinate: rigCoordinate(body.rig, first.coordinate),
    change,
  };
}

/** How near the greatest value is found, as a share of a value that none exceeds. */
const RESOLUTION: number = 1e-6;

/** A number that no value of a comfort exceeds over a time. */
function boundComfort(
  source: IMeasureSource,
  { start, end }: IAutoMovieMotionInterval,
): number {
  if (start === end) return 0;
  const cuts: readonly number[] = [
    start,
    ...[...new Set(source.cuts)].filter((cut) => cut > start && cut < end).sort((
      a,
      b,
    ) => a - b),
    end,
  ];
  return Math.max(0, ...cuts.slice(1).map((to, index) => {
    const range: IMeasureRange | IMeasureOpen = source.enclose(cuts[index]!, to, null);
    return range.type === "open" ? 0 : range.most;
  }));
}
