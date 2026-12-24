import type { IAutoMovieMotionInterval, IAutoMovieStagedEvent, IAutoMovieStagedMotion, IAutoMovieStagingAddress } from "@automovie/interface";

/** Find when a group of statements lasts in a finished motion. */
export namespace AutoMovieKinematicsGroupTiming {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: Pick<IAutoMovieStagedMotion, "instants" | "events">;

    /** The group, with one pass for each cycle around it. */
    readonly group: IAutoMovieStagingAddress;

    /**
     * Paths of the statements that hold until something else stops them. Their end is that
     * of the staging and tells nothing about the group.
     */
    readonly open: readonly IAutoMovieStagingAddress["path"][];
  }

  /**
   * Read when the group begins and ends, or `null` when nothing of it happened.
   *
   * A group has no events of its own. Its ends are the instants `begin` and `end` that
   * stand directly in it. Where one is missing or was not reached, the first second of a
   * begin, an instant or an impact below the group counts, and the last second of an end,
   * an instant or an impact. Where only one end is known, both are that second.
   *
   * All passes of a cycle inside the group belong to it. The cost grows with the instants
   * and the events.
   */
  export function read({ motion, group, open }: IProps): IAutoMovieMotionInterval | null {
    const within = ({ path, passes }: IAutoMovieStagingAddress): boolean =>
      path.length > group.path.length && group.path.every((id: string, index: number): boolean => id === path[index]) &&
      group.passes.every((pass: number, index: number): boolean => pass === passes[index]);
    const direct = (name: "begin" | "end"): number | null =>
      motion.instants.find(({ statement }): boolean => within(statement) &&
        statement.path.length === group.path.length + 1 && statement.passes.length === group.passes.length &&
        statement.path[statement.path.length - 1] === name)?.second ?? null;
    const lasts = ({ path }: IAutoMovieStagingAddress): boolean => open.some((one: readonly string[]): boolean =>
      one.length === path.length && one.every((id: string, index: number): boolean => id === path[index]));

    const events: readonly IAutoMovieStagedEvent[] = motion.events.filter(({ statement }): boolean => within(statement));
    const begins: readonly number[] = events.filter(({ kind }): boolean => kind === "begin" || kind === "instant" || kind === "impact")
      .map(({ second }): number => second);
    const ends: readonly number[] = events.filter(({ kind, statement }): boolean => kind === "instant" || kind === "impact" || (kind === "end" && !lasts(statement)))
      .map(({ second }): number => second);
    const start: number | null = direct("begin") ?? (begins.length > 0 ? Math.min(...begins) : null);
    const end: number | null = direct("end") ?? (ends.length > 0 ? Math.max(...ends) : null);
    const known: number | null = start ?? end;
    return known === null ? null : { start: known, end: end ?? known };
  }
}
