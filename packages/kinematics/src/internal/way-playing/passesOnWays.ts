import type {
  IAutoMovieResolvedDuration,
  IAutoMovieStagingAddress,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { locateStatement } from "../finding-placing/locateStatement";
import { groundTracks } from "../frame-moving/groundTracks";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import type { IWorld } from "../leg-solving/IWorld";
import { passesAside } from "../leg-solving/passesAside";
import { groundMovement } from "../root-carrying/groundMovement";
import { addressKey } from "../staging-reading/addressKey";
import type { ICoveredWay } from "./ICoveredWay";
import { coverWay } from "./coverWay";
import { secondCovered } from "./secondCovered";

/**
 * Tell how long each pass lasts that a frame needs for a way, by its duration.
 *
 * The way is read once for each cycle, from the movement that the paths and the bases give by themselves
 * at the present seconds. Each pass begins where the one before it ends within its bounds. Where the
 * frame covers no whole way any more, the last pass lasts to the end of its cycle, and those behind it
 * want nothing.
 *
 * @param unproven Takes the warning for a covered way that is not proven, placed at its statement.
 *   The caller tells it, because the round that reads the ways is timed again.
 * @returns Nothing without such a cycle, and then no movement is laid.
 */
export function passesOnWays(
  timed: ITimed,
  unproven: IPasses["tell"],
): readonly AutoMovieKinematicsMomentTimes.IWanted[] {
  const { staging, passes, schedule: { seconds } } = timed;
  const { tolerance } = staging.staging;
  if (!staging.durations.some(({ prefers }) => wayOf(prefers) !== null))
    return [];
  const world: IAutoMovieStagingResult<IWorld> = groundMovement(
    { ...timed, passes: passesAside(passes, "/passes") },
    new Set(),
    groundTracks,
  );
  if (!world.success) {
    world.errors.forEach((error) => passes.tell(error));
    return [];
  }

  const cycles: ReadonlyMap<string, number> = new Map(
    staging.cycles.map(({ address, until }) => [addressKey(address), until]),
  );
  const runs: Map<string, IRun> = new Map();
  const wanted: AutoMovieKinematicsMomentTimes.IWanted[] = [];
  // A frame that asks for this very movement is an ordinary one in it.
  for (const [duration, one] of world.value.timed.staging.durations.entries()) {
    const way: IAutoMovieResolvedDuration.IWay | null = wayOf(one.prefers);
    if (way === null || one.statement === null) continue;
    const { path, passes: numbers } = one.statement;
    const cycle: string = addressKey({ path, passes: numbers.slice(0, -1) });
    const run: IRun | undefined = runs.get(cycle) ??
      open(cycle, way, seconds[one.from]!, one.statement);
    if (run === undefined) continue;
    runs.set(cycle, run);
    const { covered, end, next: start } = run;
    if (start >= end) continue;
    const reached: number | null = secondCovered(
      covered,
      start,
      way.metres,
      tolerance.distance,
    );
    const lasts: number = (reached ?? end) - start;
    if (lasts > 0) wanted.push({ duration, seconds: lasts });
    run.next = reached === null
      ? end
      : start + Math.min(one.most, Math.max(one.least, lasts));
  }
  return wanted;

  function open(
    cycle: string,
    way: IAutoMovieResolvedDuration.IWay,
    start: number,
    statement: IAutoMovieStagingAddress,
  ): IRun | undefined {
    if (start === Infinity) return undefined;
    const last: number = seconds[1]!;
    const covered: IAutoMovieStagingResult<ICoveredWay> = coverWay(
      world.value!,
      way,
      { start, end: last },
    );
    if (!covered.success) {
      covered.errors.forEach((error) => passes.tell(error));
      return undefined;
    }
    covered.warnings?.forEach((warning) => unproven({
      ...warning,
      segments: locateStatement(staging.staging.statements, statement),
    }));
    const until: number = seconds[cycles.get(cycle) ?? 1]!;
    return {
      covered: covered.value,
      end: until < Infinity ? until : last,
      next: start,
    };
  }
}

/** The passes of one cycle, as far as they are timed. */
interface IRun {
  readonly covered: ICoveredWay;

  /** The second at which the cycle ends. */
  readonly end: number;

  /** The second at which its next pass begins. */
  next: number;
}

function wayOf(
  prefers: IAutoMovieResolvedDuration["prefers"],
): IAutoMovieResolvedDuration.IWay | null {
  return prefers !== null && typeof prefers !== "number" && prefers.type === "way"
    ? prefers
    : null;
}
