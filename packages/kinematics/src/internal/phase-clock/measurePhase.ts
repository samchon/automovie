import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCycle,
  IAutoMovieMotionHumanPhases as Phases,
} from "@automovie/interface";

import type { IPhaseInputs } from "./IPhaseInputs";
import { beatTime } from "./beatTime";
import { prepareBeatSource } from "./prepareBeatSource";
import { repeatSeconds } from "./repeatSeconds";
import { scaledSeconds } from "./scaledSeconds";

/**
 * Return seconds, a missing projection, or a refusal of an inconsistent time.
 * A part or split uses a whole duration independent of the opening instant.
 */
export function measurePhase(
  length: Context.IData<Phases.Length>,
  opening: number,
  inputs: IPhaseInputs,
  relativeOnly: boolean = false,
  beats: ReturnType<typeof prepareBeatSource> = prepareBeatSource(inputs),
): number | "service" | "timing" {
  function measure(
    value: Context.IData<Phases.Length>,
    relative: boolean = relativeOnly,
  ): number | "service" | "timing" {
    const result: number | "service" | "timing" = measurePhase(
      value,
      opening,
      inputs,
      relative,
      beats,
    );
    return typeof result === "number" && !(result >= 0 && Number.isFinite(result))
      ? "timing"
      : result;
  }
  if (typeof length === "number") return length;
  const film: number = inputs.start + opening;
  switch (length.type) {
    case "parameter": {
      const values: Readonly<Record<string, number>> | undefined = inputs.parameters;
      return values && Object.hasOwn(values, length.name)
        ? values[length.name]!
        : "service";
    }
    case "action-tempo":
      return length.seconds * (inputs.tempo ?? 1);
    case "transport":
    case "paced": {
      const amount = length.type === "paced" ? length.amount : length.reach;
      const pace = length.pace;
      if (typeof amount !== "number" || !pace) return "service";
      if (!(amount >= 0 && pace.amount > 0 && pace.seconds > 0 &&
          [amount, pace.amount, pace.seconds].every(Number.isFinite))) return "timing";
      if (amount === 0) return 0;
      // Keep the usual rounding for normal products. Dividing the smaller
      // factor first avoids overflow when rescuing a tiny product with a
      // tiny denominator, or underflow when reducing an oversized one.
      const product = amount * pace.seconds;
      const duration = !Number.isFinite(product) || product < 2.2250738585072014e-308
        ? Math.min(amount, pace.seconds) / pace.amount * Math.max(amount, pace.seconds)
        : product / pace.amount;
      return duration > 0 && Number.isFinite(duration) ? duration : "timing";
    }
    case "longest": {
      if (!length.of.length) return "timing";
      let longest: number = 0;
      for (const option of length.of) {
        const value: ReturnType<typeof measure> = measure(option);
        if (typeof value !== "number") return value;
        longest = Math.max(longest, value);
      }
      return longest;
    }
    case "part": {
      const whole: ReturnType<typeof measure> = measure(length.of, true);
      if (typeof whole !== "number") return whole;
      const share: ReturnType<typeof measure> = measure(length.share, true);
      return typeof share === "number" ? whole * share : share;
    }
    case "split": {
      const whole: ReturnType<typeof measure> = measure(length.of, true);
      const lead: ReturnType<typeof measure> = measure(length.lead, true);
      if (typeof whole !== "number") return whole;
      if (typeof lead !== "number") return lead;
      const fraction: number = length.most ?? 1;
      if (!(fraction > 0 && fraction <= 1)) return "timing";
      const cap: number = whole * fraction;
      if (length.exact && lead > cap) return "timing";
      const taken: number = Math.min(lead, cap);
      return length.take === "lead" ? taken : whole - taken;
    }
    case "sided": {
      const side: "left" | "right" | null | undefined = inputs.side?.(
        length.by,
      );
      return side ? measure(length[side]) : "service";
    }
    case "oneFooted":
      return inputs.oneFooted === undefined
        ? "service"
        : measure(inputs.oneFooted ? length.match : length.otherwise);
    case "entered": {
      const entry: IPhaseInputs["entered"] = inputs.entered;
      if (
        !entry ||
        entry.family !== length.family ||
        !Object.hasOwn(entry.events, length.event)
      )
        return measure(length.otherwise);
      const interval: typeof length.interval = length.interval;
      let delta: ReturnType<typeof measure>;
      if (typeof interval === "object" && "limb" in interval) {
        const side: "left" | "right" | null | undefined = inputs.side?.(
          interval.side,
        );
        if (!side || !entry[interval.limb]) return "service";
        delta =
          measure(entry[interval.limb] === side ? interval.same : interval.alternating, true);
      } else delta = measure(interval ?? 0, true);
      if (typeof delta !== "number") return delta;
      const span: number = entry.events[length.event]! + delta - inputs.start;
      if (span < 0 && length.least === undefined)
        return measure(length.otherwise);
      return Math.max(span, length.least ?? 0) * (length.share ?? 1);
    }
    case "at":
      return relativeOnly ? "timing" : length.time - opening;
    case "film":
    case "until": {
      if (relativeOnly) return "timing";
      const target: number | null | undefined = length.type === "film"
        ? length.time
        : inputs.event?.(length.against, length.event);
      if (typeof target !== "number") return "service";
      const before: ReturnType<typeof measure> = measure(
        length.before ?? 0,
        true,
      );
      const after: ReturnType<typeof measure> = measure(
        length.type === "until" ? (length.after ?? 0) : 0,
        true,
      );
      if (typeof before !== "number") return before;
      if (typeof after !== "number") return after;
      return Math.max(0, target - film - before) + after;
    }
    case "beat": {
      if (relativeOnly) return "timing";
      const at: number | null = beatTime(length, inputs, beats);
      return at === null ? "timing" : at - opening;
    }
    case "cycle": {
      if (
        relativeOnly ||
        !(length.start >= 0 &&
        length.start < 1 &&
        length.end > length.start)
      )
        return "timing";
      const cycle: IAutoMovieMotionCycle.IPlanned | null | undefined = inputs.cycle?.(
        length.entity,
        length.cycle,
      );
      if (!cycle) return "service";
      // Reconcile the inverse on a shared boundary. A rounded-up turn count
      // alone can select the next revolution and lose an entire stride.
      const n: number = Math.floor(cycle.turns(film) - length.start);
      if (!Number.isSafeInteger(n)) return "timing";
      const turn: number = cycle.when(n + length.start) < film ? n + 1 : n;
      return cycle.when(turn + length.end) - film;
    }
    case "operation":
      return inputs.operation
        ? (inputs.operation(length) ?? "service")
        : repeatSeconds(length);
    case "reaction": {
      if (relativeOnly) return "timing";
      const movement: ReturnType<typeof measure> = measure(
        length.movement,
        true,
      );
      if (typeof movement !== "number") return movement;
      const at: number | null | undefined = inputs.reaction?.(length, movement);
      return typeof at !== "number" ? "service" : Math.max(0, at - film);
    }
    case "scaled":
      return scaledSeconds(length, inputs.sizes?.[length.by]);
    case "aimed": {
      const { reach, target } = length;
      if (typeof reach !== "number" || typeof target !== "number")
        return "service";
      if (!(reach >= 0 && target >= 0)) return "timing";
      // McIntosh, Mon-Williams and Tresilian (2018), table 1, as specified
      // by IAutoMovieMotionHumanTiming. The shortest fitted reach is 170 mm.
      const amplitude: number = Math.max(170, reach * 1000);
      return (-306.07 +
        297.27 * Math.log10(amplitude) +
        0.65 * (target *
        1000)) /
        1000;
    }
    case "anticipation":
    case "between":
    case "choice":
    case "default":
    case "fault":
    case "latency":
    case "range":
    case "scattered":
      return inputs.quantity?.(length) ?? "service";
  }
}
