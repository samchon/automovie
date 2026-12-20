import type {
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

/** Select the outer iteration before interpreting an inner first or last. */
export function resolveInstant(
  data: Pick<Reader, "actions" | "cues" | "interactions">,
  cue: IAutoMovieMotionPerformance.ICue,
  capture?: (row: Reader.IAction) => void,
): number | null {
  let at: number | undefined;
  switch (cue.type) {
    case "cue":
      at = data.cues.find((row) => row.track === cue.track && row.event === cue.event &&
        row.index === cue.index)?.filmSecond;
      break;
    case "hit":
      at = data.interactions.filter((row) => row.kind === "hit" && row.target === cue.on &&
        (cue.by === undefined || cue.by === row.actor))[cue.index ?? 0]?.filmSecond;
      break;
    case "instant": {
      let rows: Reader.IAction[] = data.actions.filter((row) =>
        row.performer === cue.performer && row.action === cue.anchor &&
        row.occurrence.iterations.length === cue.iterations.length &&
        row.occurrence.path.length === cue.calls.length + 1 &&
        cue.calls.every((call, i) => call === row.occurrence.path[i]) &&
        (cue.name === null || row.instants.some((x) => x.name === cue.name)));
      for (const [i, selector] of cue.iterations.entries()) {
        if (!rows.length) return null;
        let ordinal: number = rows[0]!.occurrence.iterations[i]!;
        if (typeof selector === "number") ordinal = selector;
        else for (const row of rows) {
          const current: number = row.occurrence.iterations[i]!;
          ordinal = selector === "first" ? Math.min(current, ordinal) : Math.max(current, ordinal);
        }
        rows = rows.filter((row) => row.occurrence.iterations[i] === ordinal);
      }
      if (rows.length !== 1) return null;
      const row: Reader.IAction = rows[0]!;
      if (cue.name === null) at = row.decisive ?? row.entry;
      else {
        const anchors: Reader.IAnchor[] = row.instants.filter((item) => item.name === cue.name);
        if (anchors.length !== 1) return null;
        at = anchors[0]!.filmSecond;
      }
      capture?.(row);
      break;
    }
  }
  if (at === undefined) return null;
  const value: number = at + (cue.offset ?? 0);
  return Number.isFinite(value) ? value : null;
}
