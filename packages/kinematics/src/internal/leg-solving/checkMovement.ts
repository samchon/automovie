import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { measureClearance } from "../edge-passing/measureClearance";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IMovedFrame } from "../frame-adding/IMovedFrame";
import { balancedLook } from "../least-work/balancedLook";
import { simulatedIn } from "../loose-running/simulatedIn";
import { trackLoose } from "../loose-running/trackLoose";
import { forcesOfPhases } from "../outside-influence/forcesOfPhases";
import { silenceStatements } from "../staging-opening/silenceStatements";
import { strikesAt } from "../strike-resolving/strikesAt";
import { followWays } from "../way-playing/followWays";
import type { ILook } from "./ILook";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { retimeCorrections } from "./retimeCorrections";

/**
 * Test the movement as it would be played, from the begin of its steps on. What lies before that was
 * tested when it was finished.
 *
 * @param step Number of the step whose bodies are asked for their distances, or `null` for all bodies.
 * @param last The last look, or `null`. What still stands of it keeps its answer, also after a change of
 *   the times or of a statement.
 * @param moved Frames that are tested against where additions want them. While they are left out,
 *   these additions count as untested.
 * @param until The second up to which it is played, when a leg ends before the staging does.
 * @param known Distances measured since the last look at the same staging. Absent, those of that look are
 *   gone on from.
 * @param skipSupports Leaves the balance out. A second look at the same movement that goes on from this one
 *   reads only what is missing.
 * @returns The look with what it was asked of, so that the next one can begin at it.
 */
export function checkMovement(
  timed: ITimed,
  movement: IMovement,
  step: number | null,
  last: ILook | null,
  moved: readonly IMovedFrame[] = [],
  until: number = Infinity,
  known: ILook["distances"] | null = null,
  skipSupports: boolean = false,
): IAutoMovieStagingResult<ILook> {
  const { passes, staging, reads, schedule } = timed;
  // What hangs on the staging and its seconds is taken over only where nothing changed beside the movement.
  const alike: ILook | null = last?.staging === staging && last.schedule === schedule &&
    timed.tracks.every((one, index): boolean => one === last.tracks[index])
    ? last
    : null;
  const { pieces, masses, outside, runs } = movement;
  const ways: ReturnType<typeof followWays> = followWays(timed, pieces, alike);
  if (!ways.success) return ways;
  const wanted: readonly AutoMovieKinematicsBaseChecking.IWanted[] = [
    ...ways.value.map((one) => one.wanted),
    ...moved.flatMap((one) => one.wanted),
  ];
  const forces: ILook["forces"] = alike?.outside === outside
    ? alike.forces
    : forcesOfPhases(timed, outside);
  const told: Parameters<ITimed["passes"]["tell"]>[] = [];
  const followed: ILook["followed"] = trackLoose(
    { ...timed, passes: { ...passes, tell: (...one) => told.push(one) } },
    { pieces, masses, runs },
    alike,
  );
  const heard: ILook["heard"] = alike?.followed === followed
    ? alike.heard
    : told;
  heard.forEach((one) => passes.tell(...one));
  const tracks: ILook["tracks"] = [...timed.tracks, ...followed];
  const distances: ReturnType<typeof measureClearance> = measureClearance(
    timed,
    { pieces },
    step,
    known ?? (last?.staging === staging ? last.distances : null),
  );
  const loose: ILook["loose"] = alike?.requests === timed.requests
    ? alike.loose
    : simulatedIn(timed);
  const { touches } = timed;
  const isStruckAlike: boolean = alike !== null &&
    alike.requests === timed.requests &&
    alike.touches === touches;
  const blows: ILook["blows"] = isStruckAlike ? alike!.blows : [...strikesAt(timed).values()].flat()
    .filter(({ kind }) => kind === "goal" || kind === "touch")
    .map(({ second, a, b }) => ({ second, bodies: [a.body, b.body].filter((
      body,
    ) => body >= 0) }));
  const interval: IAutoMovieMotionInterval = {
    start: schedule.seconds[timed.begin]!,
    end: Math.min(until, schedule.seconds[1]!),
  };
  findingsOf(distances).forEach((finding) => passes.tell(finding));
  const checked: IAutoMovieStagingResult<AutoMovieKinematicsBaseChecking.IChecked> = passes.checkBase(
    staging.staging.id,
    {
      staging: timed.unreadWays ? silenceStatements(staging, timed.unreadWays) : staging,
      schedule,
      reads,
      pieces,
      masses,
      clearances: distances.value!.measured.map(({ clearance }) => clearance),
      wanted,
      tracks,
      forces,
      loose,
      blows,
      opened: [...timed.opened].flatMap(([statement, times]) =>
        times.map((interval) => ({ statement, interval })),
      ),
      interval,
      last,
      ...(skipSupports && { skipSupports }),
    },
  );
  if (!checked.success) return checked;
  const timing = retimeCorrections(timed, movement, checked.value, blows);
  return {
    success: true,
    value: {
      staging,
      schedule,
      interval,
      pieces,
      masses,
      wanted,
      tracks,
      forces,
      loose,
      touches,
      blows,
      timing,
      checked: timing.measured === checked.value.violations
        ? checked.value
        : { ...checked.value, violations: timing.measured },
      distances: distances.value!,
      ways: ways.value,
      outside,
      requests: timed.requests,
      runs,
      followed,
      heard,
      ...(skipSupports && { supported: balancedLook(last) }),
    },
  };
}
