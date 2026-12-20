import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest,
  IAutoMoviePhysicalSimulationInput as Input,
} from "@automovie/interface";
import { AutoMoviePhysicsSimulation } from "@automovie/physics";

import { encodePhysicalArchive } from "./physicalArchive";

/** Store simulation results independently of each caller's publication allowance. */
export function installSimulation(registry: Registry): (request: IAutoMovieCompilerRequest) => Motion["simulate"] {
  const solve = registry.register<Input.IInput, {
    identity: string; result: ReturnType<typeof AutoMoviePhysicsSimulation.solve>;
  }, string, "content">({
    name: "motion.simulation", keying: "content",
    execute: (context, { input }) => ({ success: true, value: {
      identity: context.digest(input), result: context.service("physics.integrate", AutoMoviePhysicsSimulation.solve, input),
    } }),
  });
  return (request) => (input, maximumBytes) => {
    const measured = request.run({}, (context) => solve(context, { type: "content", input }));
    if (!measured.success) return measured;
    const { result, identity } = measured.value;
    if (!result.success) return { success: false, value: structuredClone(result.value),
      errors: result.errors.map((error) => ({ ...error, sources: [], iterations: [], segments: [error.path] })) };
    const history = result.value;
    const archive = encodePhysicalArchive(history, identity, maximumBytes, history);
    if (archive.success) return archive;
    return { success: false, value: { rate: history.rate, end: history.end, frames: structuredClone(history.frames) },
      errors: archive.errors.map((error) => ({ ...error, sources: [], iterations: [], segments: [] })) };
  };
}
