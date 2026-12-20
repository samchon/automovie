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
): IAutoMovieResult<readonly Reader.ICue[], Registry.IRelative<string>, readonly Reader.ICue[] | null> {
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
    function reject(segments: (string | number)[], value: string | number | null, reason: string): void {
      errors.push(motionFinding("motion.cues", "timing", ["cues", track, ...segments], value,
        "ordered finite cues", reason, "Check the track timing and names."));
    }
    switch (source.type) {
      case "sectionWave": {
        const { wave } = source;
        if (wave.distances !== undefined && (!(wave.speed > 0) || !Number.isFinite(wave.speed))) {
          reject(["wave", "speed"], wave.speed, "The wave must move forward.");
          break;
        }
        const name = wave.distances === undefined ? "times" : "distances";
        const list = wave.distances ?? wave.times;
        if (!list.length) reject(["wave", name], null, "A wave needs at least one section.");
        for (const [i, value] of list.entries()) {
          if (!(value >= 0 && Number.isFinite(value) && (!i || value >= list[i - 1]!))) {
            reject(["wave", name, i], value, "A section cannot precede its predecessor.");
            break;
          }
          add("section", wave.distances === undefined ? value : wave.start + value / wave.speed);
        }
        break;
      }
      case "beats": {
        const { start = 0, bpm, count, meter = 4 } = source.beats;
        if (count + Math.ceil(count / meter) >= 0x1_0000_0000) {
          reject(["beats", "count"], count, "The grid has more cues than an array can hold.");
          break;
        }
        if (!(Number.isSafeInteger(count) && count > 0 && bpm > 0 && Number.isFinite(bpm) &&
            Number.isSafeInteger(meter) && meter > 0 && count + Math.ceil(count / meter) < 0x1_0000_0000 &&
            Number.isFinite(start + 60 * (count - 1) / bpm))) {
          errors.push(motionFinding("motion.cues", "timing", ["cues", track], track, "a positive tempo and count",
            "The beat grid is not finite and increasing.", "Check bpm, count and meter."));
          break;
        }
        let previous = -Infinity;
        for (let i: number = 0; i < count; i++) {
          const time: number = start + 60 * i / bpm;
          if (!(time > previous)) {
            reject(["beats", "bpm"], bpm, "Consecutive beats collapse to one film second.");
            break;
          }
          previous = time;
          if (i % meter === 0) add("downbeat", time);
          add("beat", time);
        }
        break;
      }
      case "instants":
        for (const row of [...source.source.instants].sort((a, b) => a.time - b.time))
          if (!source.names || source.names.includes(row.label)) add(row.label, row.time);
        break;
      case "dialogue": {
        const rows: [string, number][] = [];
        const ids: Set<string> = new Set();
        lines: for (const [i, line] of source.lines.entries()) {
          const marks: Set<string> = new Set();
          if (!(line.end >= line.start && Number.isFinite(line.start) && Number.isFinite(line.end))) {
            reject(["lines", i, "end"], line.end, "A dialogue line requires an ordered interval.");
            break;
          }
          if (line.id !== undefined) {
            if (ids.has(line.id) || line.id.includes("/") || !line.id.length) {
              reject(["lines", i, "id"], line.id, "A line needs a unique name without slashes.");
              break;
            }
            ids.add(line.id);
          }
          for (const [j, mark] of (line.marks ?? []).entries()) {
            const path = ["lines", i, "marks", j];
            if (!line.id) {
              reject(path, mark.name, "A named mark requires a named line.");
              break lines;
            }
            if (marks.has(mark.name) || !mark.name || mark.name.includes("/")) {
              reject([...path, "name"], mark.name, "A mark must be unique within its line.");
              break lines;
            }
            if (!(mark.time >= line.start && mark.time <= line.end)) {
              reject([...path, "time"], mark.time, "A mark must lie within its line.");
              break lines;
            }
            marks.add(mark.name);
          }
          for (const key of ["accents", "phrases"] as const)
            for (const [j, value] of (line[key] ?? []).entries())
              if (!(value >= line.start && value <= line.end)) {
                reject(["lines", i, key, j], value, "The event lies outside its line.");
                break lines;
              }
          function named(name: string, at: number): void {
            rows.push([name, at]);
            if (line.id !== undefined) rows.push([line.id + "/" + name, at]);
          }
          named("lineStart", line.start);
          for (const mark of line.marks ?? []) {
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
        let previous: number = -Infinity;
        for (const [i, order] of [...source.orders.entries()].sort((a, b) => a[1].time - b[1].time)) {
          if (order.caution !== undefined && !(order.caution > 0 && order.time - order.caution >= previous)) {
            reject(["orders", i, "caution"], order.caution, "A positive caution must follow the preceding order.");
            break;
          }
          previous = order.time;
          if (order.caution !== undefined) rows.push([order.word + "Caution", order.time - order.caution]);
          rows.push([order.word, order.time]);
        }
        rows.sort((a, b) => a[1] - b[1]).forEach(([name, time]) => add(name, time));
        break;
      }
      case "passing":
      case "pulse":
        errors.push(motionFinding("motion.cues", "service", ["cues", track], source.type,
          "a measured cue stream", "This cue requires a resolved motion or a variation law.",
          "Supply the timed event stream."));
    }
  }
  return errors.length ? { success: false, value: cues.length ? cues : null, errors } : { success: true, value: cues };
}
