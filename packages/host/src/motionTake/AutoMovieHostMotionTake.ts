import type {
  IAutoMovieCompilerMotion,
  IAutoMovieConstraintError,
  IAutoMovieFilmView,
  IAutoMovieMotionTake,
  IAutoMovieMotionTakeAnchor,
  IAutoMoviePerformanceReader,
  IAutoMovieProductionReader,
  IAutoMovieResult,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";

import { openMotionTake } from "../internal/motionTake/openMotionTake";

/** Save, reopen and branch reproducible motion takes in a production. */
export namespace AutoMovieHostMotionTake {
  /** Files, root and optional creation mode for a single take operation. */
  export interface IOpenInput {
    /** Production root used to resolve the source, packages and artifact. */
    root: string;
    /**
     * Production-relative trusted module whose default export, or only exported
     * function, builds the {@link IAutoMovieHostMotionTakeSource}.
     */
    source: string;
    /** Production-relative path of the artifact to read or publish. */
    artifact: string;
    /** Omit to reopen. Creation requires an unused artifact destination. */
    create?:
      | {
          mode: "save";
          outputSeconds: number;
          entry?: number;
          side?: IAutoMovieMotionTakeAnchor["side"];
        }
      | { mode: "branch" };
  }

  /** A retained production and the exact observation admitted for this take. */
  export interface IReplay {
    readonly production: IAutoMovieProductionReader;
    /**
     * A separate editable continuation on the verified parent clock. Absent
     * when the branch asks for none, or when a warning tells why it was not made.
     */
    readonly continuation?: IAutoMovieCompilerMotion.IBranch;
    /**
     * The staging of the branch, compiled from the state at the saved second of the
     * original. Absent when the branch states none, or when a warning tells why
     * nothing of it can be drawn.
     */
    readonly restaged?: IAutoMovieStagingCompilation;
    /** The performers and props of a scene that names a performance, else none. */
    readonly sample: IAutoMoviePerformanceReader.ISample;
    /** The bodies of a scene that names a staging, else `null`. */
    readonly staged: IAutoMovieFilmView.IStaged | null;
  }

  /** An admitted artifact and the prepared runtime selected by its anchor. */
  export interface IOpenResult {
    /** The admitted take, including its input provenance. */
    take: IAutoMovieMotionTake;
    /** The runtime compiled from the trusted source. */
    replay: IReplay;
  }

  /** A cut admitted for playback before a motion take is published. */
  export interface ICutTimeline {
    readonly production: IAutoMovieProductionReader;
  }

  /** Independently usable data from a refused open, save or branch. */
  export interface IOpenFallback {
    /** Admitted edit when selection or replay refused after cut preparation. */
    cut?: ICutTimeline;
  }

  /**
   * Verify provenance and prepare replay of the authored edit.
   *
   * A saved take whose inputs changed is played as its source builds it today,
   * and a warning names each input that differs. Save and branch publish only
   * after admission. Open trusted source modules, which execute as production
   * code.
   *
   * @param props Production root, source and artifact paths, and creation mode.
   * @returns The admitted take and the prepared performance reader.
   * @throws On inputs or an artifact that cannot be read.
   */
  export async function open(
    props: AutoMovieHostMotionTake.IOpenInput,
  ): Promise<
    IAutoMovieResult<
      IOpenResult,
      IAutoMovieConstraintError | IAutoMovieCompilerMotion.IFinding,
      IOpenFallback | null
    >
  > {
    return openMotionTake(props);
  }
}
