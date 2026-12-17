import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";

import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionHistory } from "./IMotionHistory";
import type { IMotionRun } from "./IMotionRun";
import { executeMotionBlock } from "./executeMotionBlock";
import { motionBlockIssues } from "./motionBlockIssues";
import { motionProgramError } from "./motionProgramError";
import type { IMotionTraceEvent } from "./trace/IMotionTraceEvent";
import type { MotionTrace } from "./trace/MotionTrace";
import { observeMotionTrace } from "./trace/observeMotionTrace";
import { traceMotionOutput } from "./trace/traceMotionOutput";

/** Commit only fully accepted generations. A nested bind cannot overwrite a newer commit. */
export function prepareMotionProgram(
  roots: readonly IAutoMovieMotionDefinition[],
  blocks: ReadonlyMap<IAutoMovieMotionDefinition, IMotionBlock>,
  trace?: MotionTrace,
): IAutoMovieMotionPlan {
  const observer: MotionTrace | undefined = trace &&
    ((
    event: IMotionTraceEvent,
  ): void => observeMotionTrace(trace, event));
  let previous: IMotionHistory = {};
  let generation: number = 0;
  let committed: number = 0;
  return {
    bind(
      inputs: readonly IAutoMovieMotionBinding[],
      onEvent?: (event: IAutoMovieMotionEmitOutput) => void,
    ): ReturnType<IAutoMovieMotionPlan["bind"]> {
      const env: Map<string, IAutoMovieMotionBinding> = new Map();
      const errors: IAutoMovieMotionProgramError[] = [];
      for (const [index, input] of inputs.entries()) {
        const name: string = input.name;
        if (env.has(name))
          errors.push(motionProgramError(
            `inputs[${index}].name`, "", name, "Another binding has this name.",
            "Supply one value per distinct input name.",
          ));
        else env.set(name, input);
      }
      for (const [root, definition] of roots.entries()) {
        const block: IMotionBlock = blocks.get(definition)!;
        const demand: readonly number[] = (onEvent === undefined ? block : (block.observed ?? block)).demand.order;
        motionBlockIssues(block, { root }, demand, env, errors, onEvent !== undefined, true);
      }
      if (errors.length !== 0) return { success: false, value: null, errors };
      const run: IMotionRun = {
        blocks, trace: observer, errors, previous, generation: ++generation,
        accepted: true, next: {}, onEvent, identities: 0,
      };
      let value: readonly IAutoMovieMotionOutput[];
      try {
        if (roots.length === 1)
          value = executeMotionBlock(run, blocks.get(roots[0]!)!, env, { root: 0 });
        else {
          const combined: IAutoMovieMotionOutput[] = [];
          for (const [root, definition] of roots.entries()) {
            const outputs: readonly IAutoMovieMotionOutput[] = executeMotionBlock(
              run, blocks.get(definition)!, env, { root },
            );
            for (const output of outputs) combined.push(output);
            if (errors.length !== 0) break;
          }
          value = combined;
        }
      } finally {
        run.demand?.close();
        if (run.entities !== undefined) {
          for (const entity of run.entities.values()) entity.close();
          run.entities.clear();
        }
      }
      if (observer !== undefined)
        value = value.map((
          output: IAutoMovieMotionOutput,
        ): IAutoMovieMotionOutput =>
          traceMotionOutput(observer, run.generation, output));
      if (errors.length !== 0)
        return { success: false, value: value.length === 0 ? null : value, errors };
      if (run.accepted && run.generation > committed) {
        previous = run.next;
        committed = run.generation;
      }
      return { success: true, value };
    },
  };
}
