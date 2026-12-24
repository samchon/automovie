import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedEvent,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { AutoMovieKinematicsGroupTiming } from "../../services/AutoMovieKinematicsGroupTiming";

/** Read when a group begins and ends in a finished motion. */
export function readGroupTiming(
  { motion, group, open }: AutoMovieKinematicsGroupTiming.IProps,
): IAutoMovieMotionInterval | null {
  const within = ({ path, passes }: IAutoMovieStagingAddress): boolean =>
    path.length > group.path.length && group.path.every((
      id: string,
      index: number,
    ): boolean => id === path[index]) &&
    group.passes.every((pass: number, index: number): boolean => pass === passes[index]);
  const direct = (name: "begin" | "end"): number | null =>
    motion.instants.find(({ statement }): boolean => within(statement) &&
      statement.path.length === group.path.length + 1 && statement.passes.length === group.passes.length &&
      statement.path[statement.path.length - 1] === name)?.second ?? null;
  const lasts = ({ path }: IAutoMovieStagingAddress): boolean => open.some((
    one: readonly string[],
  ): boolean =>
    one.length === path.length && one.every((
      id: string,
      index: number,
    ): boolean => id === path[index]));

  const events: readonly IAutoMovieStagedEvent[] = motion.events.filter(
    ({ statement }): boolean => within(statement),
  );
  const begins: readonly number[] = events.filter(({ kind }): boolean => kind === "begin" || kind === "instant" || kind === "impact")
    .map(({ second }): number => second);
  const ends: readonly number[] = events.filter((
    { kind, statement },
  ): boolean => kind === "instant" || kind === "impact" || (kind === "end" && !lasts(statement)))
    .map(({ second }): number => second);
  const start: number | null = direct("begin") ??
    (begins.length > 0 ? Math.min(...begins) : null);
  const end: number | null = direct("end") ??
    (ends.length > 0 ? Math.max(...ends) : null);
  const known: number | null = start ?? end;
  return known === null ? null : { start: known, end: end ?? known };
}
