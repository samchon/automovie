import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerInspection as Inspection,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import type { IAutoMoviePhysicsHistory } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { encodePhysicalArchive } from "./physicalArchive";
import { solvedWindow } from "./solvedWindow";

export function publishSimulation(
  request: IAutoMovieCompilerRequest,
  reader: Reader,
  index: number,
  maximumBytes: number,
): ReturnType<Motion["physics"]["encodeSimulation"]> {
  const item: (Reader.ISimulation & { [solvedWindow]?: Inspection.ISimulation }) | undefined =
    reader.simulations[index];
  const segments = ["simulations", index];
  const solved = item?.[solvedWindow];
  if (!solved || item?.window.kind === "kinematic")
    return motionFailure("motion.encodeSimulation", "reference", index, "a retained simulated window",
      "No completed physical history belongs to this window.", segments);
  const active = request.run<true, never>({}, () => ({
    success: true,
    value: true,
  }));
  if (!active.success) return active;
  const { playback, steps } = solved;
  const { end, rate, ownership, impulses, contacts, identity } = playback;
  const history: IAutoMoviePhysicsHistory = {
    end,
    rate,
    ownership,
    impulses,
    contacts,
    frames: steps.map(({ frame }) => frame),
  };
  const archive = encodePhysicalArchive(
    history,
    identity,
    maximumBytes,
    history,
  );
  if (archive.success) return { success: true, value: archive.value };
  return {
    success: false,
    value: { rate, end, frames: structuredClone(history.frames) },
    errors: archive.errors.map((error) => ({
      ...error,
      segments,
      sources: [],
      iterations: [],
    })),
  };
}
