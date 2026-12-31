import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import type { AutoMovieKinematicsStretchOrder } from "../../services/AutoMovieKinematicsStretchOrder";
import { leadsOfRolling } from "../contact-resting/leadsOfRolling";
import { dividePhases } from "../phase-cut/dividePhases";
import { groupMoments } from "../phase-cut/groupMoments";
import { nearestCut } from "../phase-cut/nearestCut";
import { prepareRoots } from "../root-carrying/prepareRoots";
import type { IPlayedWay } from "../way-playing/IPlayedWay";
import type { ITimed } from "./ITimed";

/**
 * Take another form of a staging at the seconds that are known.
 *
 * Its statements have the numbers of those before, and some of them may ask for nothing or read
 * other frames. No second is asked for again, so both forms speak of the same times. A gap that
 * a silent statement leaves in the phases is no fault of the author, so it is not told.
 */
export function restageTimed(
  timed: ITimed,
  staging: IAutoMovieResolvedStaging,
): IAutoMovieStagingResult<ITimed> {
  if (staging === timed.staging) return { success: true, value: timed };
  const { passes, schedule: { seconds, missed }, staging: before } = timed;
  const reads: IAutoMovieStagingResult<IAutoMovieResolvedReads> = passes.findReads(
    staging.staging.id,
    { staging },
  );
  if (!reads.success) return reads;
  // The seconds stay the same object, because what was laid for them is known by it.
  const phases: readonly IAutoMovieResolvedPhase[] = dividePhases(
    staging,
    groupMoments(seconds, nearestCut(staging.staging.tolerance.time), staging.statements, staging.bodies),
  );
  const schedule: IAutoMovieResolvedSchedule = { seconds, phases, missed };
  const holders: IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]> = passes.readHolders(
    { staging, schedule },
  );
  if (!holders.success) return holders;
  const steps: IAutoMovieStagingResult<readonly AutoMovieKinematicsStretchOrder.IStep[]> = passes.orderStretches(
    {
      staging,
      schedule,
      reads: reads.value,
      open: [],
      ...(timed.begin === 0 ? {} : { begin: timed.begin }),
    },
  );
  if (!steps.success) return steps;
  const ways: readonly IPlayedWay[] = timed.ways.flatMap((
    played,
  ): readonly IPlayedWay[] => {
    const { way } = played;
    const { statement, frames } = staging.statements[way.statement]!;
    if (statement.type !== "path") return [];
    if (frames === before.statements[way.statement]!.frames) return [played];
    const [frame, within] = frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
    return [{ ...played, way: { ...way, frame, in: within } }];
  });
  const still: ITimed = prepareRoots({
    passes, staging, reads: reads.value, schedule, ways, begin: timed.begin, cut: timed.cut, curved: timed.curved, opened: timed.opened,
    rates: timed.rates.filter(({ statement }) => staging.statements[statement]!.statement.type === "path"),
    holders: holders.value, steps: steps.value, requests: [],
    // Every second is known here, so no contact is looked for.
    open: [], rolling: { layers: [], written: [], led: [] }, tracks: timed.tracks, hurried: [], told: [],
    ...(timed.touches === undefined ? {} : { touches: timed.touches }),
    ...(timed.demand === undefined ? {} : { demand: timed.demand }),
  });
  return { success: true, value: { ...still, rolling: leadsOfRolling(still) } };
}
