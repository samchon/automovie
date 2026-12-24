import type {
  AutoMovieMotionHumanScheduledInstant,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

/**
 * Read a scheduled instant on the film clock. The performer's own anchors and
 * actions come before another performer's action of the same id, which has to be
 * the only one. Null for a name that is absent or stands for several instants.
 */
export function resolveScheduledInstant(
  performer: string,
  at: Context.IData<AutoMovieMotionHumanScheduledInstant>,
  timing: Pick<Reader, "actions" | "cues">,
  anchors: ReadonlyMap<string, readonly Reader.IAnchor[]>,
): number | null {
  if (typeof at === "number") return at;
  if (at.type === "film") return at.time;
  const { of, event, index = 0, offset = 0 } = at;
  function pick(rows: readonly Reader.IAnchor[]): number | null {
    const found: Reader.IAnchor | undefined = rows
      .filter((row) => event === undefined || row.name === event)
      .sort((a, b) => a.filmSecond - b.filmSecond)[index];
    return found ? found.filmSecond + offset : null;
  }
  const layer: readonly Reader.IAnchor[] | undefined = anchors.get(of);
  if (layer) return pick(layer);
  const named: readonly Reader.IAction[] = timing.actions.filter(
    (row) => row.action === of,
  );
  const own: readonly Reader.IAction[] = named.filter(
    (row) => row.performer === performer,
  );
  const rows: readonly Reader.IAction[] = own.length ? own : named;
  if (rows.some((row) => row.performer !== rows[0]!.performer)) return null;
  if (rows.length) return pick(event === undefined
    ? rows.map((row) => ({ name: of, filmSecond: row.decisive ?? row.entry }))
    : rows.flatMap((row) => row.instants));
  return pick(
    timing.cues.filter((cue) => cue.track === of).map((cue) => ({
      name: cue.event,
      filmSecond: cue.filmSecond,
    })),
  );
}
