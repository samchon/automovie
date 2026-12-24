import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieStaging } from "../staging/IAutoMovieStaging";
import type { IAutoMovieStagedLoad } from "../staging/compiled/IAutoMovieStagedLoad";
import type { IAutoMovieStagingContinuation } from "../staging/compiled/IAutoMovieStagingContinuation";
import type { AutoMovieStagingFindingKind } from "../staging/report/AutoMovieStagingFindingKind";
import type { IAutoMovieStagingCompilation } from "../staging/report/IAutoMovieStagingCompilation";
import type { AutoMovieCompilerSide } from "./AutoMovieCompilerSide";
import type { IAutoMovieCompilerSelection } from "./IAutoMovieCompilerSelection";
import type { IAutoMovieCompilerStorage } from "./IAutoMovieCompilerStorage";

/** Compile stagings of one entry. What is played needs no compiler afterwards. */
export interface IAutoMovieCompilerStaging {
  /**
   * Compile one staging into a motion and a report.
   *
   * What is wrong refuses nothing that can be drawn. A failure then brings the motion that
   * comes nearest to the declaration, with everything that is not as declared among its
   * errors, and that motion can be played like any other. Its value is `null` only when
   * there is nothing to draw.
   *
   * Findings stand at the author's own lines. The same request is answered
   * without computing it again until an edit reaches it. An edit computes only
   * the parts that it reaches.
   *
   * Each part of the work is told to the session's observer as a service named
   * `staging.<part>`, when it begins and when it ends. A part that works for one
   * statement adds a space and the statement: its ids joined with `/`, then `#`
   * and its passes joined with `.`.
   */
  compile(
    request: IAutoMovieCompilerStaging.IRequest,
  ): IAutoMovieResult<
    IAutoMovieStagingCompilation,
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    IAutoMovieStagingCompilation | null
  >;

  /**
   * Take the compilation that an earlier process stored, or compile and store it.
   *
   * What was stored is used only when everything that it read in the declarations
   * is equal today. The same answer comes from both ways, and `type` tells which
   * one was gone. The places in the source are those of today. Damaged or missing
   * bytes cause a compile. A motion that is not all as declared is stored with its
   * findings and brings them again. When the storage fails, the answer still comes, with a
   * warning. An edit during the work gives a `stale` finding. Without an identity
   * of the session nothing is stored, and a `storage` warning says so. A staging
   * that is used only here is compiled and stored too.
   */
  keep(
    request: IAutoMovieCompilerStaging.IRequest,
    storage: IAutoMovieCompilerStorage,
  ): Promise<IAutoMovieResult<
    IAutoMovieCompilerStaging.IKept,
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale" | "storage">,
    IAutoMovieCompilerStaging.IKept | null
  >>;

  /**
   * Read what the relations of a staging bear at one second of its motion.
   *
   * No motion holds forces, because they follow from how its bodies move. So they are found
   * when somebody asks. The staging is read again for it: from what the session has computed,
   * or anew when its motion came from an earlier process.
   *
   * There is one entry for each relation of the motion, in their order, and `null` for one
   * that does not hold at the second or bears nothing. What is wrong with the staging is told
   * by `compile` and not again here. A failure means that there is no motion to read.
   */
  loads(
    request: IAutoMovieCompilerStaging.ILoadRequest,
  ): IAutoMovieResult<
    readonly (IAutoMovieStagedLoad | null)[],
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    null
  >;
}
export namespace IAutoMovieCompilerStaging {
  /** What is asked. */
  export interface IRequest {
    /** The staging: its id, a selection, or a declaration used only here. */
    readonly staging: string | IAutoMovieStaging | IAutoMovieCompilerSelection<"staging">;

    /**
     * The motion that it continues. A body of the same id and the same rig that
     * states no `start` then begins in the state of that second, with its speeds
     * and its loose parts. Absent, nothing went before.
     */
    readonly continues?: IAutoMovieStagingContinuation;
  }

  /** The second at which loads are asked. */
  export interface ILoadRequest extends IRequest {
    /** The second on the clock of the staging. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /** A compilation that now stands in the storage. */
  export interface IKept {
    /** Whether it was read from the storage or compiled. */
    readonly type: "restored" | "rebuilt";

    /** Motion and report. */
    readonly compilation: IAutoMovieStagingCompilation;

    /** Address of its bytes. */
    readonly address: string;

    /**
     * Bytes.
     *
     * @minimum 0
     * @multipleOf 1
     */
    readonly size: number;
  }
}
