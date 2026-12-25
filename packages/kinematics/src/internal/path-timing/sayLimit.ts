import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { PathLimitKind } from "./PathLimitKind";

/** A limit as a finding names it, by its rig where one states it. */
export function sayLimit(
  along: readonly AutoMovieKinematicsPathTiming.ITrack[],
  track: number,
  by: PathLimitKind,
): string {
  const { limit }: AutoMovieKinematicsPathTiming.ITrack = along[track];
  const name: string = by === "speed"
    ? "speed"
    : by === "acceleration"
      ? "gain of speed"
      : by === "braking"
        ? "loss of speed"
        : "change of acceleration";
  return limit === null
    ? `the greatest ${name} of curve ${track}`
    : `the greatest ${name} of curve ${track}, the limit "${limit.field}" of "${limit.part}" on "${limit.body}"`;
}
