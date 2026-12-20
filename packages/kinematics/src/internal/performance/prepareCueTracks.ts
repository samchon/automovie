import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";

export function prepareCueTracks(
  tracks: Context.IData<Performance["cues"]>,
): IAutoMovieResult<readonly Reader.ICue[], Registry.IRelative<string>, null> {
  const cues: Reader.ICue[] = [];
  const errors: Registry.IRelative<string>[] = [];
  for (const [track, source] of Object.entries(tracks ?? {})) {
    const counts: Map<string, number> = new Map();
    function add(event: string, filmSecond: number): void {
      if (!Number.isFinite(filmSecond)) {
        errors.push(motionFinding("motion.cues", "timing", ["cues", track], event,
          "a finite cue", "The event cannot be placed.", "Check the track time and rate."));
        return;
      }
      const index: number = counts.get(event) ?? 0;
      cues.push({ track, event, index, filmSecond });
      counts.set(event, index + 1);
    }
    if (!("type" in source)) {
      for (const cue of source) add(cue.name, cue.time);
      continue;
    }
    switch (source.type) {
      case "beats": {
        const { start = 0, bpm, count, meter = 4 } = source.beats;
        if (!(Number.isSafeInteger(count) && count > 0 && bpm > 0 && Number.isFinite(bpm) &&
            Number.isSafeInteger(meter) && meter > 0 && count + Math.ceil(count / meter) < 2 ** 32 &&
            Number.isFinite(start + 60 * (count - 1) / bpm))) {
          errors.push(motionFinding("motion.cues", "timing", ["cues", track], track, "a positive tempo and count",
            "The beat grid is not finite and increasing.", "Check bpm, count and meter."));
          break;
        }
        for (let i: number = 0; i < count; i++) {
          const time: number = start + 60 * i / bpm;
          add("beat", time);
          if (i % meter === 0) add("downbeat", time);
        }
        break;
      }
      case "instants":
        for (const row of source.source.instants)
          if (!source.names || source.names.includes(row.label)) add(row.label, row.time);
        break;
      case "dialogue": {
        const rows: [string, number][] = [];
        const ids: Set<string> = new Set();
        for (const line of source.lines) {
          const marks: Set<string> = new Set();
          if (line.id !== undefined) {
            if (ids.has(line.id) || line.id.includes("/"))
              errors.push(motionFinding("motion.cues", "duplicate", ["cues", track], line.id,
                "a unique line id without slashes", "Line references are ambiguous.", "Rename the line."));
            ids.add(line.id);
          }
          function named(name: string, at: number): void {
            rows.push([name, at]);
            if (line.id !== undefined) rows.push([line.id + "/" + name, at]);
          }
          named("lineStart", line.start);
          for (const mark of line.marks ?? []) {
            if (marks.has(mark.name)) errors.push(motionFinding("motion.cues", "duplicate",
              ["cues", track], mark.name, "a unique mark", "This mark is ambiguous.", "Rename the mark."));
            marks.add(mark.name);
            if (line.id !== undefined) rows.push([line.id + "/mark/" + mark.name, mark.time]);
          }
          for (const accent of line.accents ?? []) named("accent", accent);
          for (const phrase of line.phrases ?? []) named("phraseEnd", phrase);
          named("lineEnd", line.end);
        }
        rows.sort((a, b) => a[1] - b[1]).forEach(([name, time]) => add(name, time));
        break;
      }
      case "orders": {
        const rows: [string, number][] = [];
        for (const order of source.orders) {
          if (order.caution !== undefined) rows.push([order.word + "Caution", order.time - order.caution]);
          rows.push([order.word, order.time]);
        }
        rows.sort((a, b) => a[1] - b[1]).forEach(([name, time]) => add(name, time));
        break;
      }
      default:
        errors.push(motionFinding("motion.cues", "service", ["cues", track], source.type,
          "a measured cue stream", "This cue requires a resolved motion or a variation law.",
          "Supply the timed event stream."));
    }
  }
  return errors.length ? { success: false, value: null, errors } : { success: true, value: cues };
}
