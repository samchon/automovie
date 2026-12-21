import { AutoMovieCompiler, type IAutoMovieCompilerExecution } from "@automovie/compiler";
import type { IAutoMoviePreparationHost } from "@automovie/interface";

const PHASES: ReadonlySet<string> = new Set<IAutoMoviePreparationHost.Phase>([
  "state",
  "proximity",
  "alignment",
  "alignmentTrial",
  "settlement",
  "replanning",
  "subjectBinding",
  "humanTracks",
  "catchBinding",
  "performanceBinding",
]);

/**
 * Count the preparation work a run starts through a request-scoped
 * `AutoMovieCompiler({ observe })` execution observer, instead of timing it.
 *
 * After salsa's `assert_logs`
 * (`tests/expect_reuse_field_x_of_an_input_changes_but_fn_depends_on_field_y.rs`),
 * which names exactly the queries a revision executes again, a guard asserts
 * these counts. They are deterministic for one input, so a sampling pass that
 * prepares again, or a search that repeats whole placements, fails on any
 * machine.
 *
 * @param run The work to count, receiving the observed compiler session.
 * @param ceiling Optional largest counts. The observer throws
 *   {@link countPreparationWork.Exceeded} when a count passes its ceiling, and
 *   the result names it even if the run catches that error.
 * @returns The run's value and its counts.
 */
export function countPreparationWork<T>(
  run: (compiler: AutoMovieCompiler) => T,
  ceiling: countPreparationWork.ICeiling = {},
): countPreparationWork.IResult<T> {
  const tracker = countPreparationWork.createObserver(ceiling);
  const compiler = new AutoMovieCompiler({ observe: tracker.observe });
  let value: T | undefined;
  try {
    value = run(compiler);
  } catch (error: unknown) {
    if (!(error instanceof countPreparationWork.Exceeded)) throw error;
  } finally {
    compiler.close();
  }
  return {
    value,
    phases: { ...tracker.counts.phases },
    actions: tracker.counts.actions,
    ...(tracker.counts.exceeded === undefined ? {} : { exceeded: tracker.counts.exceeded }),
  };
}
export namespace countPreparationWork {
  /** Largest counts, by phase or `actions` for started placements. */
  export type ICeiling = Partial<Record<IAutoMoviePreparationHost.Phase | "actions", number>>;

  /** Observed phase and action placement totals. */
  export interface ICounts {
    /** Phase spans started, by phase. */
    phases: Partial<Record<IAutoMoviePreparationHost.Phase, number>>;

    /** Action placements started, nested ones included. */
    actions: number;

    /** The first count past its ceiling. */
    exceeded?: string;
  }

  /** A run's value and the preparation it started. */
  export interface IResult<T> extends ICounts {
    /** What the run returned, absent when a ceiling stopped it. */
    value: T | undefined;
  }

  /** A reusable request-scoped compiler observer tracking motion preparation spans. */
  export interface IObserver {
    /** Pass to `new AutoMovieCompiler({ observe })` or compose with another observer. */
    observe: IAutoMovieCompilerExecution.Observe;

    /** Live counts accumulated since creation or the last `reset()`. */
    counts: ICounts;

    /** Zero all counts and clear any ceiling record before measuring a subsequent step. */
    reset(): void;
  }

  /** Create a request-scoped observer that counts motion phase and action service spans. */
  export function createObserver(ceiling: ICeiling = {}): IObserver {
    const counts: ICounts = { phases: {}, actions: 0 };
    const limit = (name: keyof ICeiling, count: number): void => {
      const largest: number | undefined = ceiling[name];
      if (largest === undefined || count <= largest) return;
      counts.exceeded ??= `${name} ${count} > ${largest}`;
      throw new Exceeded(counts.exceeded);
    };
    const observe: IAutoMovieCompilerExecution.Observe = (event): void => {
      if (event.type !== "service") return;
      if (event.name.startsWith("motion.action.")) {
        limit("actions", ++counts.actions);
        return;
      }
      if (!event.name.startsWith("motion.")) return;
      const suffix: string = event.name.slice("motion.".length);
      if (!PHASES.has(suffix)) return;
      const phase = suffix as IAutoMoviePreparationHost.Phase;
      const count: number = (counts.phases[phase] ?? 0) + 1;
      counts.phases[phase] = count;
      limit(phase, count);
    };
    return {
      observe,
      counts,
      reset(): void {
        counts.phases = {};
        counts.actions = 0;
        delete counts.exceeded;
      },
    };
  }

  /** Thrown from an observer when a count passes its ceiling. */
  export class Exceeded extends Error {
    public constructor(message: string) {
      super(message);
      this.name = "countPreparationWork.Exceeded";
    }
  }
}
