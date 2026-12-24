import type {
  IAutoMovieCompilerLocated,
  IAutoMovieMotionError,
  IAutoMovieMotionInterval,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { prepareProjections } from "./prepareProjections";
import {
  retainedProps,
  retainedPropsOf,
  type IRetainedProps,
} from "./retainedProps";
import { retainedRigs, rigsOf, type Rigs } from "./retainedRigs";

export function preparePerformanceReader(
  data: Pick<Reader, "actions" | "events" | "cues" | "custody" | "contacts" | "interactions" | "simulations"> & Partial<Pick<Reader, "footfalls">>,
  interval: IAutoMovieMotionInterval,
  sample: Reader["read"],
  domains?: Reader,
  props: IRetainedProps | undefined = domains
    ? retainedPropsOf(domains)
    : undefined,
  join?: number | "replay",
  rigs: Rigs | undefined = domains ? rigsOf(domains) : undefined,
  selected?: ReadonlySet<string>,
): Reader {
  const { start, end } = interval;
  function admitted({ filmSecond, side }: Reader.IInstant): boolean {
    return filmSecond >= start && filmSecond <= end &&
      !(filmSecond === start &&
        side === "left") && !(filmSecond === end &&
        side === "right");
  }
  function read(instant: Reader.IInstant): ReturnType<Reader["read"]> {
    const { filmSecond } = instant;
    if (!admitted(instant))
      return motionFailure("motion.read", "range", Number.isFinite(filmSecond) ? filmSecond : null,
        `an available side in [${start}, ${end}]`, "This instant lies outside the retained playback interval.");
    return sample(instant);
  }
  function missing(
    prop: string,
    instant: Reader.IInstant,
  ): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieMotionError>> {
    if (!admitted(instant)) return { success: false, value: null, errors: [{
      domain: "motion", kind: "parameter", severity: "error", performer: prop, act: "soft", instance: 1,
      path: "", segments: ["instant"], sources: [], iterations: [], axis: "instant", value: String(instant.filmSecond),
      feasible: null, expected: "an available one-sided instant", reason: "This material instant lies outside playback.",
      fix: "Select a covered instant.",
    }] };
    return {
      success: false,
      value: null,
      errors: [
        {
          domain: "motion",
          kind: "participant",
          severity: "error",
          performer: prop,
          act: "soft",
          instance: 1,
          path: "",
          segments: ["props"],
          sources: [],
          iterations: [],
          axis: "prop",
          value: prop,
          feasible: null,
          expected: "a retained material domain",
          reason: "This prop has no prepared material domain.",
          fix: "Select a declared deformable prop.",
        },
      ],
    };
  }
  const reader: Reader = {
    interval: Object.freeze({ start, end }),
    actions: data.actions, cues: data.cues, custody: data.custody, contacts: data.contacts,
    interactions: data.interactions, simulations: data.simulations,
    events: data.events.filter((event) => event.filmSecond >= start && event.filmSecond < end),
    footfalls: (data.footfalls ?? []).filter((row) => row.filmSecond >= start && row.filmSecond < end),
    ...prepareProjections(data, props, read, admitted, selected, join === "replay" ? undefined : domains,
      join === "replay" ? undefined : join, end),
    read,
    batch(instants) {
      type Entry = {
        none?: ReturnType<typeof read>;
        left?: ReturnType<typeof read>;
        right?: ReturnType<typeof read>;
      };
      const byTime: Map<number, Entry> = new Map();
      const out: ReturnType<typeof read>[] = new Array(instants.length);
      for (let i = 0; i < instants.length; ++i) {
        const instant = instants[i]!;
        let entry = byTime.get(instant.filmSecond);
        if (!entry) byTime.set(instant.filmSecond, (entry = {}));
        const slot: "none" | "left" | "right" = instant.side ?? "none";
        const previous = entry[slot];
        if (previous) {
          out[i] = structuredClone(previous);
        } else {
          const result = read(instant);
          entry[slot] = result;
          out[i] = result;
        }
      }
      return out;
    },
    garment(request) {
      if (!domains) return motionFailure("motion.garment", "reference", request.subject,
        "a retained garment history", "This subject has no recorded cloth frames.");
      const history = domains.garment(request);
      if (!history.success) return history;
      const from = Math.max(start, history.value.start);
      const to = Math.min(end, history.value.end);
      if (from > to) return motionFailure("motion.garment", "range", request.subject,
        "a garment in this window", "The garment has no frame in the selected interval.");
      return { success: true, value: { ...history.value, start: from, end: to,
        sample: (time) => time >= from && time <= to ? history.value.sample(time) : null } };
    },
    soft: (prop, instant) => domains && admitted(instant) ? domains.soft(prop, instant) : missing(prop, instant),
    softRim: (prop, rim, instant) => domains && admitted(instant)
      ? domains.softRim(prop, rim, instant) : missing(prop, instant),
    softLoad: (prop, performer, side, instant) => domains && admitted(instant)
      ? domains.softLoad(prop, performer, side, instant) : missing(prop, instant),
  };
  if (props) Object.defineProperty(reader, retainedProps, { value: props });
  if (rigs) Object.defineProperty(reader, retainedRigs, { value: rigs });
  return reader;
}
