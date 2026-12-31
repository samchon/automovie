import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import { sameInput } from "../span-recalling/sameInput";

/**
 * The writer takes the same members by identity. A decision can also compare
 * rebuilt clock data within its leg. Services and prepared readers stay opaque.
 */
export function sameDraftClock(
  one: AutoMovieKinematicsStepPlaying.ITimed,
  other: AutoMovieKinematicsStepPlaying.ITimed,
  use: "draft" | "decision" = "draft",
): boolean {
  if (one === other) return true;
  const names: (keyof AutoMovieKinematicsStepPlaying.ITimed)[] = Object.keys(
    one,
  ) as (keyof AutoMovieKinematicsStepPlaying.ITimed)[];
  return names.length === Object.keys(other).length &&
    names.every((name) => {
      if (!Object.hasOwn(other, name)) return false;
      if (Object.is(one[name], other[name])) return true;
      return use === "decision" &&
        (name === "schedule" || name === "tracks" || name === "steps" || name === "requests" || name === "touches") &&
        sameInput(one[name], other[name]);
    });
}
