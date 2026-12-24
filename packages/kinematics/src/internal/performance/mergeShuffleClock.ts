import type {
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import { mergeOperationClock } from "./mergeOperationClock";

/** A shuffle finishes when the last moving foot lands, before any final hold. */
export function mergeShuffleClock(
  phases: IPhasePlan,
  part: Extract<IHumanAction.Part, { type: "stepShuffle" }>,
  omitPhaseEvents: boolean,
): IAutoMovieResult<IPhasePlan, Registry.IRelative<string>, null> {
  const { start, end, follow, count = 1 } = part.props;
  function time(name: string): number | undefined {
    return phases.instants.find((row) => row.name === name)?.filmSecond;
  }
  const lift: number | undefined = time(start);
  const land: number | undefined = time(end);
  const trail: number | undefined = follow ? time(follow.start) : land;
  const finish: number | undefined = follow ? time(follow.end) : land;
  if (
    lift === undefined ||
    land === undefined ||
    trail === undefined ||
    finish === undefined
  )
    return motionFailure("motion.stepShuffle", "reference",
      lift === undefined ? start : land === undefined ? end : trail === undefined ? follow!.start : follow!.end,
      "named foot windows", "A shuffle boundary is missing from the phase sequence.");
  // automovie 2765abcd, locomotion-shuffle/planHumanShuffle.readClock and
  // action-admission/admitHumanShuffleClock. A drag may overlap the lead.
  if (
    land <= lift ||
    (follow &&
    (finish <= trail ||
    trail < (follow.type === "step" ? land : lift)))
  )
    return motionFailure("motion.stepShuffle", "timing", [lift, land, trail, finish],
      "ordered foot windows", "Only a drag may start before the first foot lands.");
  const first: number = Math.max(land, finish);
  const span: number = first - lift;
  if (
    !Number.isSafeInteger(count) ||
    count < 1 ||
    (count > 1 &&
    lift + count * span > phases.seconds)
  )
    return motionFailure("motion.stepShuffle", "timing", count,
      "a positive whole number of complete steps", "The repeat count does not fit the phase clock.", ["count"]);
  const anchors: Record<string, number> = {};
  const events: Reader.IAnchor[] = [];
  for (let k: number = 1; k <= count; ++k) {
    const filmSecond: number = k === 1 ? first : lift + k * span;
    if (k > 1 && filmSecond <= events[k - 2]!.filmSecond)
      return motionFailure("motion.stepShuffle", "timing", k,
        "distinct step endings", "The phase clock cannot represent this step.");
    const name: string = `step${k}`;
    anchors[name] = filmSecond;
    events.push({ name, filmSecond });
  }
  return mergeOperationClock(
    phases,
    { seconds: phases.seconds, anchors, events },
    omitPhaseEvents,
  );
}
