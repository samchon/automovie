import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRequest as Request,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { installPerformance } from "../performance/installPerformance";
import { decodePhysicalArchive } from "./physicalArchive";
import { publishSimulation } from "./publishSimulation";
import { recordingSchedule } from "./recordingSchedule";

import { rigsOf } from "../performance/retainedRigs";
import { articulatedTracks } from "./articulatedTracks";
import { bindTracks } from "./bindTracks";

export function installRecording(
  request: Request,
  prepare: ReturnType<ReturnType<typeof installPerformance>>["prepare"],
): Pick<Motion, "record" | "replay" | "encodeSimulation" | "decodeSimulation"> {
  const record: Motion["record"] = (source, rates, demand) => {
    const result = prepare(source, demand, true);
    if (!result.success) return { ...result, value: null };
    if (!result.value) return motionFailure("motion.record", "service", null, "a prepared reader", "No reader.");
    const reader: Reader = result.value;
    const schedules: Motion.ISchedule[] = [];
    if (!rates.length) return motionFailure("motion.record", "range", 0,
      "one or more publication rates", "The rate list is empty.");
    for (const rate of rates) {
      const schedule = recordingSchedule(reader, rate);
      if (!schedule) return motionFailure("motion.record", "range", null,
        "a positive rational film rate", "The schedule is not representable.");
      schedules.push(schedule);
    }
    const samples: Map<number, Reader.ISample> = new Map();
    for (const schedule of schedules) for (const filmSecond of schedule.filmSeconds) {
      if (samples.has(filmSecond)) continue;
      const sample = reader.read({ filmSecond });
      if (!sample.success) return sample;
      samples.set(filmSecond, sample.value);
    }
    const terminal: Reader.ISample = samples.get(reader.interval.end)!;
    const rigs = rigsOf(reader);
    const decoded: Motion.IDecoded[] = [];
    const binding = { actions: reader.actions, cues: reader.cues, contacts: reader.contacts,
      simulations: reader.simulations, interval: reader.interval, opening: samples.get(reader.interval.start) };
    for (const schedule of schedules) {
      const { rate, filmSeconds } = schedule;
      const tracks: Motion.ITrack[] = [];
      for (const [i, subject] of terminal.performers.entries()) {
        const rows: Reader.ISubject[] = [];
        for (const time of filmSeconds) {
          const row = samples.get(time)!.performers[i];
          if (row?.id !== subject.id) return motionFailure("motion.record", "reference", subject.id,
            "a continuous performer track", "The performer is missing from an interior sample.");
          rows.push(row);
        }
        const bound = articulatedTracks(rows, filmSeconds, rigs?.get(subject.id));
        if (!bound) return motionFailure("motion.record", "reference", subject.id,
          "a continuous joint hierarchy", "The recorded set of bones changes in this schedule.");
        tracks.push(...bound);
      }
      const effects = filmSeconds.map((filmSecond) => ({
        filmSecond, samples: structuredClone(samples.get(filmSecond)!.effects),
      }));
      const payload = { rate, tracks, effects, particles: [], custody: structuredClone(reader.custody) };
      const key = request.run({}, (context) => ({ success: true,
        value: context.digest({ binding, schedule, payload }) }));
      if (!key.success) return { ...key, value: null };
      decoded.push({ ...payload, source: key.value });
    }
    const key = request.run({}, (context) => ({ success: true,
      value: context.digest({ binding, schedules, identities: decoded.map((item) => item.source) }) }));
    if (!key.success) return { ...key, value: null };
    return { success: true, value: { source: key.value, reader, schedules, terminal, decoded } };
  };
  return {
    record,
    replay(source, decoded) {
      const original = typeof source !== "string" && "reader" in source ? source : null;
      const previous = original?.decoded.find((item) => item.rate.numerator === decoded.rate.numerator &&
        item.rate.denominator === decoded.rate.denominator);
      if (original && !previous) return motionFailure("motion.replay", "reference", null,
        "a recorded rate", "This schedule was not requested.");
      const bound = typeof source !== "string" && "reader" in source ? source.reader : source;
      const rebuilt = record(bound, [decoded.rate]);
      if (!rebuilt.success) return motionFailure("motion.replay", "reference", null,
        "a bound recording", rebuilt.errors[0]!.reason);
      const expected = rebuilt.value.decoded[0]!;
      const valid = request.run({}, (context) => ({ success: true,
        value: context.digest(expected) === context.digest(decoded) &&
          (!previous || previous.source === expected.source) }));
      if (!valid.success) return { ...valid, value: null };
      if (!valid.value) return motionFailure("motion.replay", "reference", decoded.source,
        "matching source, rate, track order and complete samples", "Decoded playback differs from its bound source.");
      const reader = rebuilt.value.reader;
      const data = structuredClone(decoded);
      const rigs = rigsOf(reader);
      const groups: Motion.ITrack[][] = [];
      for (const track of data.tracks) {
        if (track.joint === "root") groups.push([]);
        groups[groups.length - 1]!.push(track);
      }
      const playback = groups.map((rows) => bindTracks(rows, rigs?.get(rows[0]!.performer)));
      return { success: true, value: preparePerformanceReader({ ...reader, custody: data.custody },
        reader.interval, (instant) => {
          const sample = reader.read(instant);
          if (!sample.success) return sample;
          const effects = data.effects.find((row) => row.filmSecond === instant.filmSecond);
          return { success: true, value: { ...sample.value,
            effects: effects ? structuredClone(effects.samples) : sample.value.effects,
            performers: sample.value.performers.map((subject, i) => playback[i]!(subject, instant.filmSecond)),
          } };
        }, reader, undefined, "replay") };
    },
    encodeSimulation(source, index, maximumBytes) {
      const prepared = prepare(source);
      if (!prepared.success) return { ...prepared, value: null };
      return publishSimulation(request, prepared.value, index, maximumBytes);
    },
    decodeSimulation(bytes, identity, limits) {
      const active = request.run<true, never>({}, () => ({ success: true, value: true }));
      if (!active.success) {
        const error = active.errors[0]!;
        return { success: false, value: null, errors: [{ ...error, kind: "stale" }] };
      }
      return decodePhysicalArchive(bytes, identity, limits);
    },
  };
}
