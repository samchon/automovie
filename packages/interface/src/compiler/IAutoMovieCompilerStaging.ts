import type { IAutoMovieCompilerFinding } from "../errors/IAutoMovieCompilerFinding";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieSkinTrack } from "../model/IAutoMovieSkinTrack";
import type { IAutoMovieMotionInterval } from "../motion/schedule/IAutoMovieMotionInterval";
import type { IAutoMovieStaging } from "../staging/IAutoMovieStaging";
import type { IAutoMovieStagingDemand } from "../staging/IAutoMovieStagingDemand";
import type { IAutoMovieStagedLoad } from "../staging/compiled/IAutoMovieStagedLoad";
import type { IAutoMovieStagedMotion } from "../staging/compiled/IAutoMovieStagedMotion";
import type { IAutoMovieStagingContinuation } from "../staging/compiled/IAutoMovieStagingContinuation";
import type { AutoMovieStagingFindingKind } from "../staging/report/AutoMovieStagingFindingKind";
import type { IAutoMovieStagingCompilation } from "../staging/report/IAutoMovieStagingCompilation";
import type { IAutoMovieStagingReport } from "../staging/report/IAutoMovieStagingReport";
import type { AutoMovieCompilerSide } from "./AutoMovieCompilerSide";
import type { IAutoMovieCompilerModel } from "./IAutoMovieCompilerModel";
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
   * Compile only the playable motion of a staging, without building the staging report.
   *
   * Skips report verification and pre-correction motion synthesis when only motion curves
   * are needed. A subsequent `report()` or `compile()` call reuses the cached motion
   * without re-solving the staging.
   */
  motion(
    request: IAutoMovieCompilerStaging.IRequest,
  ): IAutoMovieResult<
    IAutoMovieStagedMotion,
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    IAutoMovieStagedMotion | null
  >;

  /**
   * Build the staging report for a staging, reusing any already-compiled motion in the
   * session without re-solving.
   */
  report(
    request: IAutoMovieCompilerStaging.IRequest,
  ): IAutoMovieResult<
    IAutoMovieStagingReport,
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    IAutoMovieStagingReport | null
  >;

  /**
   * Prepare a reusable load reader for a staging so repeated timestamp queries evaluate
   * relation loads directly without re-entering staging compilation.
   *
   * The returned reader covers the compiled motion's interval on the staging clock
   * (capped by `demand.horizon` when supplied), returns `null` entries for relations
   * that are inactive at a queried second (including outside the interval or at infinite
   * bounds), and retains the compiled snapshot from when it was prepared across later
   * edits or session close. Each `read({ second, side })` is equivalent to calling
   * `loads({ ...request, second, side })` on that snapshot.
   */
  prepareLoads(
    request: IAutoMovieCompilerStaging.IRequest,
  ): IAutoMovieResult<
    IAutoMovieCompilerStaging.ILoadReader,
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    IAutoMovieCompilerStaging.ILoadReader | null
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
   * by `compile` and not again here. The value is `null` only when there is no motion to read.
   */
  loads(
    request: IAutoMovieCompilerStaging.ILoadRequest,
  ): IAutoMovieResult<
    readonly (IAutoMovieStagedLoad | null)[],
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    readonly (IAutoMovieStagedLoad | null)[] | null
  >;

  /**
   * Solve the skins of one body over an interval of its motion: their contacts, their correctives
   * and their strain, as keys between which a drawing blends.
   *
   * Ask in short intervals that share their ends, in the order in which they are played. Each is
   * an answer of its own, and an edit solves only those anew in which the body moves otherwise.
   * Moving parts have keys at both ends, read from inside the interval. A still part can
   * have a single key. For an exact second outside the keys and their proved holds, ask for
   * an interval of zero length. At a jump select the incoming side with a matching
   * `demand.point` and side `left`. The terminal second always uses the incoming side.
   *
   * A skin that nothing of this changes has no track. A skin that cannot be solved has none
   * either, is drawn as its joints place it, and is named by a finding. What is wrong with the
   * staging or the model is told by their own `compile`. The value is `null` only when there is
   * no motion, no such body or no model.
   */
  skins(
    request: IAutoMovieCompilerStaging.ISkinRequest,
  ): IAutoMovieResult<
    readonly IAutoMovieSkinTrack[],
    IAutoMovieCompilerFinding<AutoMovieStagingFindingKind | "stale">,
    readonly IAutoMovieSkinTrack[] | null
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

    /**
     * Optional consumer demand narrowing horizon, tolerance, active outputs or
     * whether the report is computed. Absent, the full declared staging is compiled.
     */
    readonly demand?: IAutoMovieStagingDemand;
  }

  /**
   * Reusable reader for relation loads at arbitrary seconds of a prepared staging.
   *
   * Covers the compiled motion's interval on the staging clock, returns `null` for
   * inactive relations (including outside the interval or at `±Infinity`), and retains
   * its immutable compiled snapshot across later session edits or close.
   * Reads remain equivalent to `loads()` on that snapshot and independent
   * of the completed preparation request's lifetime.
   */
  export interface ILoadReader {
    /** Read what each relation of the motion bears at `second`, or `null` when inactive. */
    read(props: {
      readonly second: number;
      readonly side: AutoMovieCompilerSide;
    }): readonly (IAutoMovieStagedLoad | null)[];
  }

  /** The second at which loads are asked. */
  export interface ILoadRequest extends IRequest {
    /** The second on the clock of the staging. */
    readonly second: number;

    /** From which side a change at this second is read. */
    readonly side: AutoMovieCompilerSide;
  }

  /** The body and the interval whose skins are asked. */
  export interface ISkinRequest extends IRequest {
    /** Id of the body in the staging. */
    readonly body: string;

    /** The model that draws the body. */
    readonly model: IAutoMovieCompilerModel.ISource;

    /** The seconds that are solved, on the clock of the staging. */
    readonly interval: IAutoMovieMotionInterval;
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
