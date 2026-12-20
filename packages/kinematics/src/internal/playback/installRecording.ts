import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRequest as Request,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import type { installPerformance } from "../performance/installPerformance";
import { decodePhysicalArchive } from "./physicalArchive";
import { publishSimulation } from "./publishSimulation";
import { recordingSchedule } from "./recordingSchedule";

// three.js 7817146 examples/jsm/loaders/GLTFLoader.js:2181-2261.
// Keep exact key values, linear translation and shortest-arc rotations.
function readTrack(track: Motion.ITrack, time: number): IAutoMovieRigidTransform {
  const { filmSeconds: times, frames } = track;
  let i: number = 0;
  let j: number = times.length - 1;
  while (i < j) {
    const mid: number = Math.ceil((i + j) / 2);
    if (times[mid]! <= time) i = mid;
    else j = mid - 1;
  }
  const a: IAutoMovieRigidTransform = frames[i]!;
  if (time === times[i] || i === frames.length - 1) return structuredClone(a);
  const b: IAutoMovieRigidTransform = frames[i + 1]!;
  const t: number = (time - times[i]!) / (times[i + 1]! - times[i]!);
  return { position: V.prepareLerp(a.position, b.position)(t), rotation: Q.prepareSlerp(a.rotation, b.rotation)(t) };
}

export function installRecording(
  request: Request,
  prepare: ReturnType<ReturnType<typeof installPerformance>>["prepare"],
): Pick<Motion, "record" | "replay" | "encodeSimulation" | "decodeSimulation"> {
  const record: Motion["record"] = (source, rates, demand) => {
    const result = prepare(source, demand);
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
    const decoded: Motion.IDecoded[] = [];
    const binding = { actions: reader.actions, cues: reader.cues, contacts: reader.contacts,
      simulations: reader.simulations, interval: reader.interval, opening: samples.get(reader.interval.start) };
    for (const schedule of schedules) {
      const { rate, filmSeconds } = schedule;
      const tracks: Motion.ITrack[] = [];
      for (const [i, subject] of terminal.performers.entries()) {
        const frames: IAutoMovieRigidTransform[] = [];
        for (const time of filmSeconds) {
          const row = samples.get(time)!.performers[i];
          if (row?.id !== subject.id) return motionFailure("motion.record", "reference", subject.id,
            "a continuous performer track", "The performer is missing from an interior sample.");
          frames.push(structuredClone(row.root));
        }
        tracks.push({ performer: subject.id, joint: "root", filmSeconds: [...filmSeconds], frames });
      }
      const effects = filmSeconds.map((filmSecond) => ({
        filmSecond, samples: structuredClone(samples.get(filmSecond)!.effects),
      }));
      const payload = { rate, tracks, effects, particles: [], custody: structuredClone(reader.custody) };
      const key = request.run({}, (context) => ({ success: true,
        value: context.digest({ binding, schedule, payload }) }));
      if (!key.success) return key;
      decoded.push({ ...payload, source: key.value });
    }
    const key = request.run({}, (context) => ({ success: true,
      value: context.digest({ binding, schedules, identities: decoded.map((item) => item.source) }) }));
    if (!key.success) return key;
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
      if (!valid.success) return valid;
      if (!valid.value) return motionFailure("motion.replay", "reference", decoded.source,
        "matching source, rate, track order and complete samples", "Decoded playback differs from its bound source.");
      const reader = rebuilt.value.reader;
      const data = structuredClone(decoded);
      return { success: true, value: preparePerformanceReader({ ...reader, custody: data.custody },
        reader.interval, (instant) => {
          const sample = reader.read(instant);
          if (!sample.success) return sample;
          const effects = data.effects.find((row) => row.filmSecond === instant.filmSecond);
          return { success: true, value: { ...sample.value,
            effects: effects ? structuredClone(effects.samples) : sample.value.effects,
            performers: sample.value.performers.map((subject, i) => ({
              ...subject, root: readTrack(data.tracks[i]!, instant.filmSecond),
            })),
          } };
        }, reader) };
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
