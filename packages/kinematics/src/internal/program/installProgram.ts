import type {
  IAutoMovieCompilerSelection,
  IAutoMovieFormationPoseTake,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerRequest as Request,
} from "@automovie/interface";

import { sampleGait } from "../clip/sampleGait";
import { prepareMovementLaws } from "../movement/prepareMovementLaws";
import { prepareComposition } from "../performance/prepareComposition";
import type { registerPhaseClock } from "../performance/registerPhaseClock";
import { prepareFlightLaws } from "../projectile-flight/prepareFlightLaws";
import { executeProgram } from "./executeProgram";
import { registerProgram } from "./registerProgram";

export function installProgram(
  registry: Registry,
  clock: ReturnType<typeof registerPhaseClock>,
): (
  request: Request,
) => Pick<Motion["author"], "gait" | "program"> {
  const resolve = registerProgram(registry);
  const gait = registry.register<Parameters<typeof sampleGait>[0], IAutoMovieFormationPoseTake, string, "content">(
    {
      name: "motion.gait",
      keying: "content",
      execute: (context, { input }) =>
        context.service("motion.gait.sample", sampleGait, input),
    },
  );
  return (request) => ({
    gait: (skeleton, declaration, samples) => request.run({}, (context) =>
      gait(context, { type: "content", input: [skeleton, declaration, samples] })),
    program(source) {
      const selection: IAutoMovieCompilerSelection<"program"> = typeof source === "string"
        ? { target: "program", id: source } : "type" in source ? { target: "program", id: source.id } : source;
      const result = request.run({ selection, local: typeof source !== "string" && "type" in source ? source : undefined },
        (context) => resolve(context, { type: "content", input: selection }));
      if (!result.success) return result;
      const program = result.value;
      return { success: true, value: {
        bind(inputs, options) {
          let performance: Reader | undefined;
          function readPerformance(
            demand?: Reader.IRequest,
          ): Reader | undefined {
            if (options?.performance === undefined) return undefined;
            if (
              demand && !(typeof options.performance === "object" && "read" in options.performance)
            ) {
              const selected = request.motion.author.prepare(options.performance, demand);
              return selected.success ? selected.value : undefined;
            }
            if (performance) return performance;
            const prepared = request.motion.author.prepare(options.performance);
            if (prepared.success) performance = prepared.value;
            return performance;
          }
          const evaluateMovement = prepareMovementLaws(request, readPerformance);
          const evaluateFlight = prepareFlightLaws();
          return executeProgram(program, inputs, {
            evaluate(command, occurrence, input, slot) {
              if (command.type === "solve") return evaluateFlight(command, occurrence, input, slot)
                ?? evaluateMovement(command, occurrence, input, slot);
              if (command.type !== "compose") return null;
              const human = input(command.input);
              if (human?.type !== "human" || !("performer" in human))
                return null;
              if (options?.performance !== undefined && !readPerformance())
                return null;
              const parameters: Record<string, number> = Object.create(null);
              for (const parameter of program.parameters) {
                if (
                  parameter.type !== "seconds" || parameter.clock !== "duration"
                )
                  continue;
                const bound = input(parameter.name);
                if (bound?.type === "seconds")
                  parameters[parameter.name] = bound.value;
              }
              const composed = request.run({}, (context) => prepareComposition(context,
                clock, command, human, occurrence, {
                  start: performance?.interval.start ?? 0, parameters,
                  prior: performance?.actions ?? [], cues: performance?.cues ?? [],
                }));
              return composed.success ? composed.value.output : null;
            },
          }, options?.onEvent);
        },
      } };
    },
  });
}
