import type { IAutoMoviePreparationHost } from "@automovie/interface";

/**
 * Count the preparation work a run starts, through the host's phase and
 * progress ports, instead of timing it.
 *
 * After salsa's `assert_logs`
 * (`tests/expect_reuse_field_x_of_an_input_changes_but_fn_depends_on_field_y.rs`),
 * which names exactly the queries a revision executes again, a guard asserts
 * these counts. They are deterministic for one input, so a sampling pass that
 * prepares again, or a search that repeats whole placements, fails on any
 * machine. The run replaces any installed ports and restores them afterwards;
 * it forwards nothing.
 *
 * @param run The work to count.
 * @param ceiling Optional largest counts. The port that passes one throws
 *   {@link countPreparationWork.Exceeded} so a runaway search stops early, and
 *   the result names it even if the run catches that error.
 * @returns The run's value and its counts.
 */
export function countPreparationWork<T>(
  run: () => T,
  ceiling: countPreparationWork.ICeiling = {},
): countPreparationWork.IResult<T> {
  const host: IAutoMoviePreparationHost = globalThis as IAutoMoviePreparationHost;
  const phase: IAutoMoviePreparationHost["__automovieMotionPhase"] = host.__automovieMotionPhase;
  const progress: IAutoMoviePreparationHost["__automovieMotionProgress"] = host.__automovieMotionProgress;
  const result: countPreparationWork.IResult<T> = { value: undefined, phases: {}, actions: 0 };
  const limit = (name: keyof countPreparationWork.ICeiling, count: number): void => {
    const largest: number | undefined = ceiling[name];
    if (largest === undefined || count <= largest) return;
    result.exceeded ??= `${name} ${count} > ${largest}`;
    throw new countPreparationWork.Exceeded(result.exceeded);
  };
  host.__automovieMotionPhase = (name: IAutoMoviePreparationHost.Phase): (() => void) => {
    const count: number = (result.phases[name] ?? 0) + 1;
    result.phases[name] = count;
    limit(name, count);
    return (): void => undefined;
  };
  host.__automovieMotionProgress = (event: IAutoMoviePreparationHost.IEvent): void => {
    if (event.type !== "action" || event.milliseconds !== undefined) return;
    limit("actions", ++result.actions);
  };
  try {
    result.value = run();
  } catch (error: unknown) {
    if (!(error instanceof countPreparationWork.Exceeded)) throw error;
  } finally {
    if (phase === undefined) delete host.__automovieMotionPhase;
    else host.__automovieMotionPhase = phase;
    if (progress === undefined) delete host.__automovieMotionProgress;
    else host.__automovieMotionProgress = progress;
  }
  return result;
}
export namespace countPreparationWork {
  /** Largest counts, by phase or `actions` for started placements. */
  export type ICeiling = Partial<Record<IAutoMoviePreparationHost.Phase | "actions", number>>;

  /** A run's value and the preparation it started. */
  export interface IResult<T> {
    /** What the run returned, absent when a ceiling stopped it. */
    value: T | undefined;

    /** Phase spans started, by phase. */
    phases: Partial<Record<IAutoMoviePreparationHost.Phase, number>>;

    /** Action placements started, nested ones included. */
    actions: number;

    /** The first count past its ceiling. */
    exceeded?: string;
  }

  /** Thrown from a port when a count passes its ceiling. */
  export class Exceeded extends Error {
    public constructor(message: string) {
      super(message);
      this.name = "countPreparationWork.Exceeded";
    }
  }
}
