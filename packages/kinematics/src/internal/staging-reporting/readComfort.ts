import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedBody,
  IAutoMovieStagingReportComfort,
} from "@automovie/interface";

import type { IComfortUse } from "../motion-measuring/IComfortUse";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IMeasureOpen } from "../motion-measuring/IMeasureOpen";
import type { IMeasureRange } from "../motion-measuring/IMeasureRange";
import type { IMeasureSource } from "../motion-measuring/IMeasureSource";
import { coordinateValue } from "../motion-measuring/coordinateValue";
import { costOfValue } from "../motion-measuring/costOfValue";
import { integrateComfort } from "../motion-measuring/integrateComfort";
import { meterSource } from "../motion-measuring/meterSource";
import { missingBody } from "../motion-measuring/missingBody";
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
    const source: IMeasureSource = meterSource(
      sourceComfort(context, number, null, during, uses),
      context.work,
    );
    const part = integrateComfort(motion, body, uses, during);
    [comfort, change, seconds] = [comfort + part.comfort, change + part.change, seconds + during.end - during.start];
    const { bound, enclose }: IBounded = boundComfort(source, during);
    const found = leastValue(
      sourceOpposite({ ...source, enclose }),
      during,
      RESOLUTION * bound,
      time,
    );
    if (typeof found === "string") continue;
    if (most === null || -found.value > most.value)
      most = { value: -found.value, at: found.second, during };
  }
  if (most === null) return null;

  const { at, during, value } = most;
  const side: AutoMovieCompilerSide = at === during.start ? "right" : "left";
  let [first, greatest]: [IComfortUse, number] = [uses[0]!, -Infinity];
  if (missingBody(body, at, side) === null) {
    for (const use of uses) {
      const added: number = costOfValue(
        use.parts,
        coordinateValue(motion, body, use.coordinate, at, side),
      ).cost;
      if (added > greatest) [first, greatest] = [use, added];
    }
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

/** A comfort whose greatest value has a bound. */
interface IBounded {
  /** A number that no value of it exceeds over the time. */
  readonly bound: number;

  /** Enclose it, with the ranges between two cuts that the bound was read from. */
  readonly enclose: IMeasureSource["enclose"];
}

/** Bound a comfort over a time by its ranges between the cuts, which the search for its greatest value asks first. */
function boundComfort(
  source: IMeasureSource,
  { start, end }: IAutoMovieMotionInterval,
): IBounded {
  if (start === end) return { bound: 0, enclose: source.enclose };
  const cuts: readonly number[] = [
    start,
    ...[...new Set(source.cuts)].filter((cut) => cut > start && cut < end).sort((
      a,
      b,
    ) => a - b),
    end,
  ];
  const ranges: Map<number, { readonly to: number; readonly range: IMeasureRange | IMeasureOpen }> = new Map();
  let bound: number = 0;
  for (const [index, to] of cuts.slice(1).entries()) {
    const range: IMeasureRange | IMeasureOpen = source.enclose(
      cuts[index]!,
      to,
      null,
    );
    ranges.set(cuts[index]!, { to, range });
    if (range.type !== "open") bound = Math.max(bound, range.most);
  }
  return {
    bound,
    enclose: (from, to, before) => {
      const known = ranges.get(from);
      return known?.to === to ? known.range : source.enclose(from, to, before);
    },
  };
}
