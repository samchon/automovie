import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieError,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPerformance,
  IAutoMovieResult,
} from "@automovie/interface";

/**
 * Prepare a declared movement through the motion compiler.
 *
 * @param movement The declaration a motion primitive returned.
 * @param inputs The roots and placed subjects referenced by this movement.
 * @returns Its bodies and surfaces, or the findings with whatever can still play.
 */
export function playMovement(
  movement: IAutoMovieMotionMovement,
  inputs: playMovement.IInputs = {},
): IAutoMovieResult<IAutoMovieMotionMoved, IAutoMovieError, IAutoMovieMotionMoved | null> {
  const owned = inputs.compiler === undefined;
  const compiler = inputs.compiler ?? new AutoMovieCompiler();
  try {
    const submitted = compiler.replace(inputs.roots ?? []);
    if (!submitted.success) return { ...submitted, value: null };
    const warnings: IAutoMovieError[] = [...(submitted.warnings ?? [])];
    const program = compiler.motion.author.program(playMovement.program);
    warnings.push(...(program.warnings ?? []));
    if (!program.success) return { ...program, warnings };
    const bound = program.value.bind([
      { type: "movement", name: "movement", value: movement },
    ], { performance: inputs.performance });
    warnings.push(...(bound.warnings ?? []));
    const outcome: IAutoMovieMotionOutput | undefined = bound.value?.[0];
    if (outcome?.type !== "movement") {
      if (!bound.success) return { ...bound, value: null, warnings };
      throw new Error("The movement program lost its outcome.");
    }
    const result = outcome.value;
    warnings.push(...(result.warnings ?? []));
    if (!bound.success) return {
      success: false, value: result.value, warnings,
      errors: [...bound.errors, ...(result.success ? [] : result.errors)],
    };
    return { ...result, warnings };
  } finally {
    if (owned) compiler.close();
  }
}

export namespace playMovement {
  export interface IInputs {
    roots?: readonly IAutoMovieDeclaration[];
    performance?: IAutoMovieMotionPerformance;
    compiler?: AutoMovieCompiler;
  }

  export const location: IAutoMovieCompilerLocation = {
    file: "gallery/src/playground/package/playMovement.ts", line: 29, column: 21,
  };

  /** Reuse the same movement parameter for solo inspection and a staged performer. */
  export const program: IAutoMovieMotionDefinition = {
    type: "program", id: "movement", location,
    parameters: [{ type: "movement", name: "movement" }],
    commands: [{
      type: "solve", id: "move", source: "move", location,
      law: { type: "movement", movement: "movement" },
    }],
    outputs: ["move"],
  };

  export function performer(id: string, movement: IAutoMovieMotionMovement): IAutoMovieMotionPerformance.IPerformer {
    return {
      id, location,
      source: {
        type: "spawn", subject: reference(id),
        frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
      actions: [{
        id: "ride", location, program,
        bindings: [{ type: "movement", name: "movement", value: movement }],
      }],
    };
  }

  export function reference(id: string): IAutoMovieCompilerReference<"model"> {
    return { type: "reference", target: "model", id, location };
  }

  /** The prepared plans of every displayed rig, a named source's first. */
  export function rigs(
    movement: IAutoMovieMotionMovement,
    inputs?: IInputs,
  ): IAutoMovieResult<IAutoMovieMotionEntityPlan[], IAutoMovieError, IAutoMovieMotionEntityPlan[]> {
    const moved: ReturnType<typeof playMovement> = playMovement(movement, inputs);
    const value: IAutoMovieMotionEntityPlan[] = (moved.value?.bodies ?? []).flatMap(
      ({ entity, ...body }) => entity === undefined ? [] : [{ ...body, entity }],
    );
    return { ...moved, value };
  }

  /** The prepared plan of the moved rig itself, after any it follows. */
  export function rig(
    movement: IAutoMovieMotionMovement,
    inputs?: IInputs,
  ): IAutoMovieResult<IAutoMovieMotionEntityPlan, IAutoMovieError, IAutoMovieMotionEntityPlan | null> {
    const moved: ReturnType<typeof rigs> = rigs(movement, inputs);
    const plan: IAutoMovieMotionEntityPlan | undefined = moved.value.at(-1);
    if (!moved.success) return { ...moved, value: plan ?? null };
    if (plan === undefined) throw new Error("The movement shows no rig.");
    return { ...moved, value: plan };
  }
}
