import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsMovementJoining } from "../../services/AutoMovieKinematicsMovementJoining";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";

/**
 * Find the statements that read a frame of another movement where that has changed behind a second.
 *
 * A movement that nothing has changed gives the same curves again, so they are compared as they are.
 * A frame that only the later plan knows counts as changed. One that nothing reads behind the second
 * does not.
 *
 * @returns Their numbers in the later plan.
 */
export function movedTracks(
  before: Plan,
  after: Plan,
  second: number,
): readonly number[] {
  if (after.tracks.length === 0) return [];
  // Only a statement that reads such a frame is looked up, so the names are written for the first one.
  let old: ReadonlyMap<string, IAutoMovieResolvedStatement> | undefined;
  return after.staging.statements.flatMap(({ address, frames }, number) => {
    const later: readonly (Track | null)[] = frames.flatMap((frame) =>
      tracksOf(after.tracks, frame),
    );
    if (later.every((track) => track === null || track.interval.end <= second))
      return [];
    old ??= new Map(before.staging.statements.map((one) => [AutoMovieKinematicsStagingNaming.nameAddress(one.address), one]));
    const earlier: readonly (Track | null)[] = (old.get(AutoMovieKinematicsStagingNaming.nameAddress(address))?.frames ?? []).flatMap(
      (frame) => tracksOf(before.tracks, frame),
    );
    const isMoved: boolean = later.some(
      (track, index) => track !== null && track.interval.end > second && !isSameBehind(earlier[index] ?? null, track, second),
    );
    return isMoved ? [number] : [];
  });
}
type Track = AutoMovieKinematicsFrameReading.ITrack;

type Plan = Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "tracks">;

/** The track of every frame of another movement within a frame, in one order. */
function tracksOf(
  tracks: readonly Track[],
  frame: IAutoMovieResolvedFrame,
): readonly (Track | null)[] {
  if (frame.type !== "derived") return [];
  if (frame.rule.type !== "base")
    return frame.of.flatMap((one) => tracksOf(tracks, one));
  return [
    tracks.find((one) => AutoMovieKinematicsMovementJoining.isSameFrame(one.frame, frame)) ?? null,
  ];
}

function isSameBehind(
  before: Track | null,
  after: Track,
  second: number,
): boolean {
  if (before === after) return true;
  if (before === null || !Object.is(before.interval.end, after.interval.end))
    return false;
  const start: number = Math.max(second, after.interval.start);
  if (before.interval.start > start) return false;
  const isSame = (
    a: IAutoMovieStagedCurve,
    b: IAutoMovieStagedCurve,
  ): boolean => {
    // The same numbers in two objects need no cut.
    if (
      a === b ||
      (a.repeats === undefined &&
      b.repeats === undefined &&
      isEqual(a.times, b.times) &&
      isEqual(a.coefficients, b.coefficients))
    )
      return true;
    const [one, other] = [
      AutoMovieKinematicsMovementJoining.cutCurve(a, start, after.interval.end),
      AutoMovieKinematicsMovementJoining.cutCurve(b, start, after.interval.end),
    ];
    return isEqual(one.times, other.times) &&
      isEqual(one.coefficients, other.coefficients);
  };
  return isSame(before.place, after.place) &&
    isSame(before.attitude, after.attitude);
}

function isEqual(a: Float64Array, b: Float64Array): boolean {
  return a.length === b.length && a.every((one, index) => Object.is(one, b[index]));
}
