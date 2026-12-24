import type {
  IAutoMovieCompilerRequest,
  IAutoMoviePhysicalSimulationInput as Input,
  IAutoMovieCompilerInspection as Inspection,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";
import { AutoMoviePhysicsSimulation } from "@automovie/physics";

import {
  encodePhysicalArchive,
  preparePhysicalPlayback,
} from "./physicalArchive";

/** Store simulation results independently of each caller's publication allowance. */
export function installSimulation(
  registry: Registry,
): (
  request: IAutoMovieCompilerRequest,
) => IBindings {
  const solve = registry.register<Input.IInput, {
    identity: string; result: ReturnType<typeof AutoMoviePhysicsSimulation.solve>;
  }, string, "content">({
    name: "motion.simulation",
    keying: "content",
    execute: (context, { input }) => ({
      success: true,
      value: {
        identity: context.digest(input),
        result: context.service(
          "physics.integrate",
          AutoMoviePhysicsSimulation.solve,
          input,
        ),
      },
    }),
  });
  return (request) => {
    const read = (input: Input.IInput) => {
      const measured = request.run({}, (context) =>
        solve(context, { type: "content", input }),
      );
      if (!measured.success) return measured;
      const { result, identity } = measured.value;
      if (!result.success) return { success: false as const, value: structuredClone(result.value),
        errors: result.errors.map((error) => ({ ...error, sources: [], iterations: [], segments: [error.path] })) };
      return { success: true as const, history: result.value, identity };
    };
    return {
      simulate(input, maximumBytes) {
        const measured = read(input);
        if (!measured.success) return measured;
        const { history, identity } = measured;
        const archive = encodePhysicalArchive(
          history,
          identity,
          maximumBytes,
          history,
        );
        if (archive.success) return { success: true, value: archive.value };
        return {
          success: false,
          value: {
            rate: history.rate,
            end: history.end,
            frames: structuredClone(history.frames),
          },
          errors: archive.errors.map((error) => ({
            ...error,
            sources: [],
            iterations: [],
            segments: [],
          })),
        };
      },
      simulation(input) {
        const measured = read(input);
        if (!measured.success) return measured;
        const { history, identity } = measured;
        const { input: effective, steps, recomputedSteps, tracking } = history;
        return {
          success: true,
          value: {
            ...structuredClone({ input: effective, steps, recomputedSteps, tracking }),
            playback: preparePhysicalPlayback(history, identity),
          },
        };
      },
    };
  };
}

interface IBindings {
  simulate: Motion["physics"]["simulate"];
  simulation: Inspection["simulation"];
}
