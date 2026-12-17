import type {
  IAutoMovieError,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovement,
  IAutoMovieMotionOutput,
  IAutoMovieMotionPlan,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieMotionCompiler } from "@automovie/motions";

// One admitted program serves every declared movement. Each call binds its own.
let program: ReturnType<typeof AutoMovieMotionCompiler.compile> | undefined;
let generation: number = 0;

/**
 * Prepare a declared movement through the motion compiler.
 *
 * @param movement The declaration a motion primitive returned.
 * @returns Its bodies and surfaces, or the findings with whatever can still play.
 */
export function playMovement(
  movement: IAutoMovieMotionMovement,
): IAutoMovieResult<IAutoMovieMotionMoved, IAutoMovieError, IAutoMovieMotionMoved | null> {
  program ??= AutoMovieMotionCompiler.compile({ roots: [{
    name: "movement",
    parameters: [{ type: "movement", name: "movement" }],
    commands: [{ type: "solve", source: "move", law: { type: "movement", movement: "movement" } }],
    outputs: [0],
  }] });
  if (!program.success) return { ...program, value: null };
  const bound: ReturnType<IAutoMovieMotionPlan["bind"]> = program.value.bind([
    { type: "movement", name: "movement", generation: ++generation, value: movement },
  ]);
  if (!bound.success) return { ...bound, value: null };
  const outcome: IAutoMovieMotionOutput | undefined = bound.value[0];
  if (outcome?.type !== "movement") throw new Error("The movement program lost its outcome.");
  return outcome.value;
}

export namespace playMovement {
  /** The prepared plans of every displayed rig, a named source's first. */
  export function rigs(
    movement: IAutoMovieMotionMovement,
  ): IAutoMovieResult<IAutoMovieMotionEntityPlan[], IAutoMovieError, IAutoMovieMotionEntityPlan[]> {
    const moved: ReturnType<typeof playMovement> = playMovement(movement);
    const value: IAutoMovieMotionEntityPlan[] = (moved.value?.bodies ?? []).flatMap(
      ({ entity, ...body }) => entity === undefined ? [] : [{ ...body, entity }],
    );
    return { ...moved, value };
  }

  /** The prepared plan of the moved rig itself, after any it follows. */
  export function rig(
    movement: IAutoMovieMotionMovement,
  ): IAutoMovieResult<IAutoMovieMotionEntityPlan, IAutoMovieError, IAutoMovieMotionEntityPlan | null> {
    const moved: ReturnType<typeof rigs> = rigs(movement);
    const plan: IAutoMovieMotionEntityPlan | undefined = moved.value.at(-1);
    if (!moved.success) return { ...moved, value: plan ?? null };
    if (plan === undefined) throw new Error("The movement shows no rig.");
    return { ...moved, value: plan };
  }
}
