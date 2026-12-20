import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionError,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";

import { retainedProps, retainedPropsOf, type IRetainedProps } from "./retainedProps";
import { prepareProjections } from "./prepareProjections";
import { retainedRigs, rigsOf, type Rigs } from "./retainedRigs";

export function preparePerformanceReader(
  data: Pick<Reader, "actions" | "events" | "cues" | "custody" | "contacts" | "interactions" | "simulations"> & Partial<Pick<Reader, "footfalls">>,
  interval: IAutoMovieMotionInterval,
  sample: Reader["read"],
  domains?: Reader,
  props: IRetainedProps | undefined = domains ? retainedPropsOf(domains) : undefined,
  join?: number | "replay",
  rigs: Rigs | undefined = domains ? rigsOf(domains) : undefined,
): Reader {
  const { start, end } = interval;
  function read(instant: Reader.IInstant): ReturnType<Reader["read"]> {
    const { filmSecond, side } = instant;
    if (!(filmSecond >= start && filmSecond <= end) ||
        (filmSecond === start && side === "left") || (filmSecond === end && side === "right"))
      return motionFailure("motion.read", "range", Number.isFinite(filmSecond) ? filmSecond : null,
        `an available side in [${start}, ${end}]`, "This instant lies outside the retained playback interval.");
    return sample(instant);
  }
  function missing(prop: string): IAutoMovieResult.IFailure<null, IAutoMovieCompilerLocated<IAutoMovieMotionError>> {
    return { success: false, value: null, errors: [{
      domain: "motion", kind: "participant", severity: "error", performer: prop, act: "soft", instance: 1,
      path: "", segments: ["props"], sources: [], iterations: [], axis: "prop", value: prop, feasible: null,
      expected: "a retained material domain", reason: "This prop has no prepared material domain.",
      fix: "Select a declared deformable prop.",
    }] };
  }
  const reader: Reader = {
    interval: Object.freeze({ start, end }),
    actions: data.actions, cues: data.cues, custody: data.custody, contacts: data.contacts,
    interactions: data.interactions, simulations: data.simulations,
    events: data.events.filter((event) => event.filmSecond >= start && event.filmSecond < end),
    footfalls: (data.footfalls ?? []).filter((row) => row.filmSecond >= start && row.filmSecond < end),
    ...prepareProjections(data, props, read, join === "replay" ? undefined : domains,
      join === "replay" ? undefined : join, end),
    read,
    batch(instants) {
      const byTime: Map<number, Map<Reader.IInstant["side"],
        IAutoMovieResult<Reader.ISample, IAutoMovieCompilerFinding, null>>> = new Map();
      return instants.map((instant) => {
        let limits: Map<Reader.IInstant["side"], ReturnType<typeof read>> | undefined = byTime.get(instant.filmSecond);
        if (!limits) byTime.set(instant.filmSecond, limits = new Map());
        const previous: ReturnType<typeof read> | undefined = limits.get(instant.side);
        if (previous) return structuredClone(previous);
        const result: ReturnType<typeof read> = read(instant);
        limits.set(instant.side, result);
        return result;
      });
    },
    garment: (request) => domains ? domains.garment(request)
      : motionFailure("motion.garment", "reference", request.subject, "a retained garment history",
        "This subject has no recorded cloth frames."),
    soft: domains ? (prop, instant) => domains.soft(prop, instant) : missing,
    softRim: domains ? (prop, rim, instant) => domains.softRim(prop, rim, instant) : missing,
    softLoad: domains ? (prop, performer, side, instant) => domains.softLoad(prop, performer, side, instant) : missing,
  };
  if (props) Object.defineProperty(reader, retainedProps, { value: props });
  if (rigs) Object.defineProperty(reader, retainedRigs, { value: rigs });
  return reader;
}
