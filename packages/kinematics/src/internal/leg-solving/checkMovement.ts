import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { measureClearance } from "../edge-passing/measureClearance";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IMovedFrame } from "../frame-adding/IMovedFrame";
import { simulatedIn } from "../loose-running/simulatedIn";
import { trackLoose } from "../loose-running/trackLoose";
import { forcesOfPhases } from "../outside-influence/forcesOfPhases";
import { wantedWays } from "../way-playing/wantedWays";
import type { ILook } from "./ILook";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { retimeCorrections } from "./retimeCorrections";

/**
 * Test the movement as it would be played, from the begin of its steps on. What lies before that was
 * tested when it was finished.
 *
 * @param step Number of the step whose bodies are asked for their distances, or `null` for all bodies.
 * @param last The last look with the same staging, times and reads, or `null`. What reads
 *   nothing that moved since then keeps its answer.
 * @param moved Frames that are tested against where additions want them. While they are left out,
 *   these additions count as untested.
 * @param until The second up to which it is played, when a leg ends before the staging does. The last look
 *   may reach further, but never less far.
 * @param known Distances measured since the last look at the same staging and seconds, or those of that look.
 * @returns The look with what it was asked of, so that the next one can begin at it.
 */
export function checkMovement(
  timed: ITimed,
  movement: IMovement,
  step: number | null,
  last: ILook | null,
  moved: readonly IMovedFrame[] = [],
  until: number = Infinity,
  known: ILook["distances"] | null = last?.distances ?? null,
): IAutoMovieStagingResult<ILook> {
  const { passes, staging, reads, schedule } = timed;
  const { pieces, masses, outside, runs } = movement;
  const ways: IAutoMovieStagingResult<readonly AutoMovieKinematicsBaseChecking.IWanted[]> = wantedWays(
    timed,
    pieces,
  );
  if (!ways.success) return ways;
  const wanted: readonly AutoMovieKinematicsBaseChecking.IWanted[] = [
    ...ways.value,
    ...moved.flatMap((one) => one.wanted),
  ];
  const forces: readonly AutoMovieKinematicsBaseChecking.IForces[] = forcesOfPhases(
    timed,
    outside,
  );
  const followed: ILook["followed"] = trackLoose(
    timed,
    { pieces, masses, runs },
    last,
  );
  const tracks: ILook["tracks"] = [...timed.tracks, ...followed];
  const distances: ReturnType<typeof measureClearance> = measureClearance(
    timed,
    { pieces },
    step,
    known,
  );
  findingsOf(distances).forEach((finding) => passes.tell(finding));
  const checked: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = passes.checkBase(
    staging.staging.id,
    {
      staging,
      schedule,
      reads,
      pieces,
      masses,
      clearances: distances.value!.measured.map(({ clearance }) => clearance),
      wanted,
      tracks,
      forces,
      loose: simulatedIn(timed),
      opened: [...timed.opened].flatMap(([statement, times]) =>
        times.map((interval) => ({ statement, interval })),
      ),
      interval: {
        start: schedule.seconds[timed.begin]!,
        end: Math.min(until, schedule.seconds[1]!),
      },
      last,
    },
  );
  if (!checked.success) return checked;
  const timing = retimeCorrections(timed, movement, checked.value);
  return {
    success: true,
    value: {
      pieces,
      masses,
      wanted,
      tracks,
      forces,
      timing,
      checked: timing.measured === checked.value.violations
        ? checked.value
        : { ...checked.value, violations: timing.measured },
      distances: distances.value!,
      runs,
      followed,
    },
  };
}
