import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRecords,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Join all parts of the engine to the compilation of a staging. */
export namespace AutoMovieCompilerStagingCompilation {
  /** What the compilation stands on. */
  export interface IProps {
    /** Where each part records what it computes. */
    readonly records: IAutoMovieCompilerRecords;

    /**
     * The rig of a body whose staging names another declaration. The package that
     * owns the declaration makes it.
     */
    readonly rig: (
      context: IAutoMovieCompilerQueryContext,
      reference: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>,
    ) => IAutoMovieStagingResult<IAutoMovieRig>;
  }

  /** The installed compilation. */
  export type ICompile = (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
  ) => IAutoMovieStagingResult<IAutoMovieStagingCompilation>;

  /**
   * Register every part and return the function that compiles a staging.
   *
   * A staging is compiled in stages, each once: rigs and names, times, ways and
   * bases, movement of the masses, places of contacts, what does not hold and
   * the solves for it, curves, loose parts, and last the judgement on what is
   * played. What a later stage changes for an earlier one, such as a load that
   * asks for more time, runs a fixed number of rounds, and rounds that did not
   * settle are in the report.
   *
   * It succeeds with a motion and a report. A wish that was missed is in the
   * report and is no failure. It fails when a name, a time or a value is
   * missing, when conditions contradict each other, and when a goal or a
   * condition is missed that the author made a demand.
   *
   * Each part is a record of its own, so an edit computes what it reaches. The
   * same staging gives the same motion to the last bit, whatever was compiled
   * before it in the session. The cost is that of the solves, whose number
   * follows from what does not hold and from the tolerance, and never from a
   * frame rate.
   */
  export function install(props: IProps): ICompile {
    // @todo Register the parts in the order above and hand each one the results
    // of the earlier ones. Every production compiles its stagings through it.
    return (_context, staging) => AutoMovieGeometryRefusalOperations.unwritten("AutoMovieCompilerStagingCompilation.install", { ...props, staging });
  }
}
