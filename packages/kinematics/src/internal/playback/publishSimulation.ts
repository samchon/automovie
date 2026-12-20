import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRequest,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalSimulation,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { encodePhysicalArchive } from "./physicalArchive";

export function publishSimulation(
  request: IAutoMovieCompilerRequest,
  reader: Reader,
  index: number,
  maximumBytes: number,
): ReturnType<Motion["encodeSimulation"]> {
  const item: Reader.ISimulation | undefined = reader.simulations[index];
  const segments: (string | number)[] = ["simulations", index];
  if (!item || item.window.kind !== "simulated")
    return motionFailure("motion.encodeSimulation", "reference", index, "a simulated window",
      "The requested simulation is absent or kinematic.", segments);
  const { window, duration } = item;
  const rate: number = 1 / window.step;
  const count: number = duration * rate;
  const names: string[] = Object.keys(window.subjects);
  if (!(Number.isSafeInteger(rate) && rate > 0 && Number.isSafeInteger(count) && count > 0 &&
        count < 2 ** 32 - 1 && names.length))
    return motionFailure("motion.encodeSimulation", "timing", rate, "an integer cache rate and complete frames",
      "The simulation cannot be represented on a physical archive clock.", segments);
  const frames: IAutoMoviePhysicalFrame[] = [];
  for (let i: number = 0; i <= count; i++) {
    const time: number = i === count ? duration : i / rate;
    const result: ReturnType<Reader["read"]> = reader.read({
      filmSecond: i === count ? window.end : window.start + time,
    });
    if (!result.success) return result;
    const bodies: IAutoMoviePhysicalFrame["bodies"] = Object.create(null);
    for (const name of names) {
      const subject: Reader.ISubject | undefined = result.value.performers.find((row) => row.id === name);
      if (!subject?.velocity || !subject.angularVelocity)
        return motionFailure("motion.encodeSimulation", "service", name, "a retained physical state",
          "No complete pose and velocity are available for this subject.", segments);
      bodies[name] = { root: { ...subject.root, velocity: subject.velocity, angularVelocity: subject.angularVelocity } };
    }
    frames.push({ time, bodies });
  }
  const prefix: IAutoMoviePhysicalSimulation.IPrefix = { frames, end: duration, rate };
  const digest = request.run({}, (context) => ({
    success: true, value: context.digest({ window, prefix, actions: reader.actions, contacts: reader.contacts }),
  }));
  if (!digest.success) return digest;
  const archive: ReturnType<typeof encodePhysicalArchive> = encodePhysicalArchive(prefix, digest.value, maximumBytes);
  if (archive.success) return archive;
  return { success: false, value: prefix, errors: archive.errors.map((error) => ({
    ...error, segments, sources: [], iterations: [],
  })) };
}
