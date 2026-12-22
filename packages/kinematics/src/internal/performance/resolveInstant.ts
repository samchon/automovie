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
      for (let i = 0; i < data.cues.length; ++i) {
        const row = data.cues[i]!;
        if (row.track === cue.track && row.event === cue.event && row.index === cue.index) {
          at = row.filmSecond;
          break;
        }
      }
      break;
    case "hit": {
      const targetIndex = cue.index ?? 0;
      let count = 0;
      for (let i = 0; i < data.interactions.length; ++i) {
        const row = data.interactions[i]!;
        if (row.kind === "hit" && row.target === cue.on && (cue.by === undefined || cue.by === row.actor)) {
          if (count === targetIndex) {
            at = row.filmSecond;
            break;
          }
          ++count;
        }
      }
      break;
    }
    case "instant": {
      const { calls = [], iterations = [] } = cue;
      const iterLen = iterations.length;
      const callsLen = calls.length;
      let rows: Reader.IAction[] = [];
      for (let i = 0; i < data.actions.length; ++i) {
        const row = data.actions[i]!;
        if (row.performer !== cue.performer || row.action !== cue.anchor ||
            row.occurrence.iterations.length !== iterLen ||
            row.occurrence.path.length !== callsLen + 1) continue;
        let sameCalls = true;
        for (let j = 0; j < callsLen; ++j) {
          if (calls[j] !== row.occurrence.path[j]) {
            sameCalls = false;
            break;
          }
        }
        if (!sameCalls) continue;
        if (cue.name !== null) {
          let hasInstant = false;
          for (let j = 0; j < row.instants.length; ++j) {
            if (row.instants[j]!.name === cue.name) {
              hasInstant = true;
              break;
            }
          }
          if (!hasInstant) continue;
        }
        rows.push(row);
      }
      for (let i = 0; i < iterLen; ++i) {
        if (!rows.length) return null;
        const selector = iterations[i]!;
        let ordinal: number = rows[0]!.occurrence.iterations[i]!;
        if (typeof selector === "number") ordinal = selector;
        else for (let r = 0; r < rows.length; ++r) {
          const current: number = rows[r]!.occurrence.iterations[i]!;
          ordinal = selector === "first" ? Math.min(current, ordinal) : Math.max(current, ordinal);
        }
        const next: Reader.IAction[] = [];
        for (let r = 0; r < rows.length; ++r) {
          if (rows[r]!.occurrence.iterations[i] === ordinal) next.push(rows[r]!);
        }
        rows = next;
      }
      if (rows.length !== 1) return null;
      const row: Reader.IAction = rows[0]!;
      if (cue.name === null) at = row.decisive ?? row.entry;
      else {
        let matched: number | undefined;
        let matchCount = 0;
        for (let j = 0; j < row.instants.length; ++j) {
          const item = row.instants[j]!;
          if (item.name === cue.name) {
            matched = item.filmSecond;
            if (++matchCount > 1) break;
          }
        }
        if (matchCount !== 1 || matched === undefined) return null;
        at = matched;
      }
      capture?.(row);
      break;
    }
    // A performance with spoken lines is refused before its instants are read.
    case "speech":
      return null;
  }
  if (at === undefined) return null;
  const value: number = at + (cue.offset ?? 0);
  return Number.isFinite(value) ? value : null;
}
