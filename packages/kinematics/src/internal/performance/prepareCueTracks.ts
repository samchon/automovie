import {
  AutoMovieGeometryRandom as Random,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";

export function prepareCueTracks(
  tracks: Context.IData<Performance["cues"]>,
  opening?: (id: string) => IAutoMovieVector3 | undefined,
): IAutoMovieResult<readonly Reader.ICue[], Registry.IRelative<string>, readonly Reader.ICue[] | null> {
  const cues: Reader.ICue[] = [];
  const errors: Registry.IRelative<string>[] = [];
  for (const [track, source] of Object.entries(tracks ?? {})) {
    const counts: Map<string, number> = new Map();
    function add(event: string, filmSecond: number): void {
      // Detect arithmetic overflow in a computed cue time.
      if (Math.abs(filmSecond) === Infinity) {
        errors.push(
          motionFinding(
            "motion.cues",
            "timing",
            ["cues", track],
            event,
            "a representable cue",
            "The event cannot be placed.",
            "Check the track time and rate.",
            { termination: "nonfinite" },
          ),
        );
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
    function reject(
      segments: (string | number)[],
      value: string | number | null,
      reason: string,
    ): void {
      errors.push(
        motionFinding(
          "motion.cues",
          "timing",
          ["cues", track, ...segments],
          value,
          "ordered cues",
          reason,
          "Check the track timing and names.",
        ),
      );
    }
    switch (source.type) {
      case "sectionWave": {
        const { wave } = source;
        if (wave.distances !== undefined && wave.speed <= 0) {
          reject(["wave", "speed"], wave.speed, "The wave must move forward.");
          break;
        }
        const name = wave.distances === undefined ? "times" : "distances";
        const list = wave.distances ?? wave.times;
        if (!list.length)
          reject(["wave", name], null, "A wave needs at least one section.");
        for (let i = 0; i < list.length; ++i) {
          const value = list[i]!;
          if (value >= 0 && (!i || value >= list[i - 1]!)) {
            add(
              "section",
              wave.distances === undefined
                ? value
                : wave.start + value / wave.speed,
            );
            continue;
          }
          reject(
            ["wave", name, i],
            value,
            "A section cannot precede its predecessor.",
          );
          break;
        }
        break;
      }
      case "beats": {
        const { start = 0, bpm, count, meter = 4 } = source.beats;
        if (count + Math.ceil(count / meter) >= 0x1_0000_0000) {
          reject(
            ["beats", "count"],
            count,
            "The grid has more cues than an array can hold.",
          );
          break;
        }
        const lastBeat = start + 60 * (count - 1) / bpm;
        // Detect arithmetic overflow in the final beat time.
        if (Number.isSafeInteger(count) && count > 0 && bpm > 0 &&
            Number.isSafeInteger(meter) && meter > 0 && count + Math.ceil(count / meter) < 0x1_0000_0000 &&
            Math.abs(lastBeat) !== Infinity) {
          let previous = -Infinity;
          for (let i: number = 0; i < count; i++) {
            const time: number = start + 60 * i / bpm;
            if (time > previous) {
              previous = time;
              if (i % meter === 0) add("downbeat", time);
              add("beat", time);
              continue;
            }
            reject(
              ["beats", "bpm"],
              bpm,
              "Consecutive beats collapse to one film second.",
            );
            break;
          }
          break;
        }
        errors.push(
          motionFinding(
            "motion.cues",
            "timing",
            ["cues", track],
            track,
            "a positive tempo and count",
            "The beat grid is not representable and increasing.",
            "Check bpm, count and meter.",
          ),
        );
        break;
      }
      case "instants":
        for (
          const row of
          [...source.source.instants].sort((a, b) => a.time - b.time)
        )
          if (!source.names || source.names.includes(row.label))
            add(row.label, row.time);
        break;
      case "dialogue": {
        const rows: [string, number][] = [];
        const ids: Set<string> = new Set();
        lines: for (let i = 0; i < source.lines.length; ++i) {
          const line = source.lines[i]!;
          const marks: Set<string> = new Set();
          if (line.end < line.start) {
            reject(
              ["lines", i, "end"],
              line.end,
              "A dialogue line requires an ordered interval.",
            );
            break;
          }
          if (line.id !== undefined) {
            if (ids.has(line.id) || line.id.includes("/") || !line.id.length) {
              reject(
                ["lines", i, "id"],
                line.id,
                "A line needs a unique name without slashes.",
              );
              break;
            }
            ids.add(line.id);
          }
          const lineMarks = line.marks;
          if (lineMarks) for (let j = 0; j < lineMarks.length; ++j) {
            const mark = lineMarks[j]!;
            const path = ["lines", i, "marks", j];
            if (!line.id) {
              reject(path, mark.name, "A named mark requires a named line.");
              break lines;
            }
            if (marks.has(mark.name) || !mark.name || mark.name.includes("/")) {
              reject(
                [...path, "name"],
                mark.name,
                "A mark must be unique within its line.",
              );
              break lines;
            }
            if (mark.time >= line.start && mark.time <= line.end) {
              marks.add(mark.name);
              continue;
            }
            reject(
              [...path, "time"],
              mark.time,
              "A mark must lie within its line.",
            );
            break lines;
          }
          for (const key of ["accents", "phrases"] as const) {
            const values = line[key];
            if (values) for (let j = 0; j < values.length; ++j) {
              const value = values[j]!;
              if (value >= line.start && value <= line.end) continue;
              reject(
                ["lines", i, key, j],
                value,
                "The event lies outside its line.",
              );
              break lines;
            }
          }
          function named(name: string, at: number): void {
            rows.push([name, at]);
            if (line.id !== undefined) rows.push([line.id + "/" + name, at]);
          }
          named("lineStart", line.start);
          if (lineMarks) for (let j = 0; j < lineMarks.length; ++j) {
            if (line.id !== undefined)
              rows.push([line.id + "/mark/" + lineMarks[j]!.name, lineMarks[j]!.time]);
          }
          if (line.accents)
            for (let j = 0; j < line.accents.length; ++j)
            named("accent", line.accents[j]!);
          if (line.phrases)
            for (let j = 0; j < line.phrases.length; ++j)
            named("phraseEnd", line.phrases[j]!);
          named("lineEnd", line.end);
        }
        rows.sort((a, b) => a[1] - b[1]);
        for (let i = 0; i < rows.length; ++i) add(rows[i]![0], rows[i]![1]);
        break;
      }
      case "orders": {
        const rows: [string, number][] = [];
        let previous: number = -Infinity;
        for (
          const [i, order] of
          [...source.orders.entries()].sort((a, b) => a[1].time - b[1].time)
        ) {
          if (order.caution !== undefined) {
            if (order.caution > 0 && order.time - order.caution >= previous) {
              previous = order.time;
              rows.push([order.word + "Caution", order.time - order.caution]);
              rows.push([order.word, order.time]);
              continue;
            }
            reject(
              ["orders", i, "caution"],
              order.caution,
              "A positive caution must follow the preceding order.",
            );
            break;
          }
          previous = order.time;
          rows.push([order.word, order.time]);
        }
        rows.sort((a, b) => a[1] - b[1]);
        for (let i = 0; i < rows.length; ++i) add(rows[i]![0], rows[i]![1]);
        break;
      }
      case "passing": {
        const { speed, width, from, direction, time } = source;
        const at = "x" in source.at
          ? source.at
          : source.at.entity === undefined
            ? undefined
            : opening?.(source.at.entity);
        if (!at) {
          reject(
            ["at"],
            "entity" in source.at ? (source.at.entity ?? null) : null,
            "The passing front needs a performer with an opening position or a world point.",
          );
          break;
        }
        if (speed <= 0) {
          reject(
            ["speed"],
            speed,
            "The front must travel at a positive speed.",
          );
          break;
        }
        if (width <= 0) {
          reject(["width"], width, "The front needs a positive width.");
          break;
        }
        const ahead = V.dot(V.subtract(at, from), direction);
        const rise = time + Math.max(0, ahead) / speed;
        const duration = width / speed;
        const peak = rise + duration / 2;
        const down = rise + duration;
        // Detect arithmetic overflow in the passing front instants.
        if (rise < peak && peak < down && Math.abs(down) !== Infinity) {
          add("rise", rise);
          add("peak", peak);
          add("down", down);
          break;
        }
        reject(
          ["time"],
          time,
          "The passing front needs three distinct representable instants.",
        );
        break;
      }
      case "pulse": {
        const { start, end, shared, own, seed, key } = source;
        if (end <= start) {
          reject(
            ["end"],
            end,
            "The pulse window needs an end after its start.",
          );
          break;
        }
        if (shared.chance < 0 || shared.chance > 1) {
          reject(
            ["shared", "chance"],
            shared.chance,
            "A probability must lie between zero and one.",
          );
          break;
        }
        if (shared.rate <= 0) {
          reject(
            ["shared", "rate"],
            shared.rate,
            "The shared rate must be positive.",
          );
          break;
        }
        if (own.minimum <= 0 || own.minimum > own.maximum) {
          const field = own.minimum > 0 ? "maximum" : "minimum";
          reject(
            ["own", field],
            own[field],
            "The personal rates must be positive and ordered.",
          );
          break;
        }
        let rate = shared.rate;
        let first = start;
        if (
          Random.createRandom(Random.deriveSeed(seed, key, "join")).float(0) >=
          shared.chance
        ) {
          const solo = Random.createRandom(
            Random.deriveSeed(seed, key, "solo"),
          );
          rate = own.minimum + (own.maximum - own.minimum) * solo.float(0);
          if (source.staggered) first += solo.float(1) / rate;
        }
        if (first >= end) break;
        const count = Math.ceil((end - first) * rate);
        if (count + cues.length >= 0x1_0000_0000) {
          reject(
            ["end"],
            end,
            "The pulse window has more beats than an array can hold.",
          );
          break;
        }
        let previous = -Infinity;
        for (let i = 0; i < count; i++) {
          const instant = first + i / rate;
          if (instant >= end) break;
          if (instant > previous) {
            add("beat", instant);
            previous = instant;
            continue;
          }
          reject(
            ["end"],
            end,
            "Consecutive pulses collapse to one film second.",
          );
          break;
        }
        break;
      }
    }
  }
  return errors.length
    ? { success: false, value: cues.length ? cues : null, errors }
    : { success: true, value: cues };
}
